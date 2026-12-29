"""Build and check the drag-to-install disk image on a Mac with Python 3.10+."""
import argparse
from contextlib import contextmanager
import hashlib
import os
from pathlib import Path
import plistlib
import shutil
import stat
import subprocess
import sys
import tempfile
import time
import zipfile

ROOT = Path(__file__).resolve().parents[1]
APP = "Asher实验室.app"
GUIDE = "使用手册 Guide.pdf"
VOLUME = "Asher Lab"
ICONS = {APP: (164, 207), "Applications": (516, 207), GUIDE: (112, 378)}
BOUNDS = "{{160, 110}, {680, 476}}"
WHEELS = {
    "ds_store-1.3.4-py3-none-any.whl": "6d8ae662921846c96b03c244a92aab19a5b4fb3d9cada118fc83cace9250f049",
    "mac_alias-2.2.4-py3-none-any.whl": "c20f95f75d7f966dd8ea2f84c317d4ff4abee0db9cc8a13b454891c15aa04226",
}


def check(test, message):
    if not test:
        raise RuntimeError(message)


def sha256(path):
    h = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()


def run(*argv):
    return subprocess.run(argv, check=True, stdout=subprocess.PIPE).stdout


@contextmanager
def mounted(image, readonly=False):
    # A private mount point also works when a copy is already open in Finder.
    mount = Path(tempfile.mkdtemp(prefix="AsherVolume-")).resolve()
    try:
        result = run("hdiutil", "attach", image, "-plist", "-nobrowse", "-noautoopen",
                     "-owners", "off", "-readonly" if readonly else "-readwrite",
                     "-mountpoint", mount)
        try:
            entries = plistlib.loads(result)["system-entities"]
            check(any(e.get("mount-point") and Path(e["mount-point"]).resolve() == mount
                      for e in entries) and mount.is_mount(), "Unexpected image mount")
            check(bool(os.statvfs(mount).f_flag & getattr(os, "ST_RDONLY", 1)) == readonly,
                  "Unexpected disk image access mode")
            yield mount
        finally:
            for attempt in range(4):
                try:
                    run("hdiutil", "detach", mount)
                    break
                except subprocess.CalledProcessError:
                    if attempt == 3:
                        raise
                    time.sleep(2)
    finally:
        if mount.exists() and not mount.is_mount():
            mount.rmdir()


def layout(mount, assets):
    from ds_store import DSStore
    from mac_alias import Alias

    background = mount / ".background.tiff"
    run("tiffutil", "-cathidpicheck", assets / "install.png", assets / "install@2x.png",
        "-out", background)
    alias = Alias.for_file(str(background))
    # The private builder mount path isn't meaningful on the user's machine.
    alias.volume.posix_path = ("/Volumes/" + VOLUME).encode()
    alias.target.folder_name = VOLUME.encode()
    with DSStore.open(str(mount / ".DS_Store"), "w+") as store:
        store["."]["vSrn"] = ("long", 1)
        store["."]["bwsp"] = {
            "ShowStatusBar": False, "WindowBounds": BOUNDS, "ContainerShowSidebar": False,
            "PreviewPaneVisibility": False, "SidebarWidth": 180, "ShowTabView": False,
            "ShowToolbar": False, "ShowPathbar": False, "ShowSidebar": False,
        }
        store["."]["icvp"] = {
            "viewOptionsVersion": 1, "backgroundType": 2, "backgroundImageAlias": alias.to_bytes(),
            "backgroundColorRed": 1., "backgroundColorGreen": 1., "backgroundColorBlue": 1.,
            "gridOffsetX": 0., "gridOffsetY": 0., "gridSpacing": 100., "arrangeBy": "none",
            "showIconPreview": False, "showItemInfo": False, "labelOnBottom": True,
            "textSize": 13., "iconSize": 86., "scrollPositionX": 0., "scrollPositionY": 0.,
        }
        store["."]["icvl"] = ("type", b"icnv")
        for name, pos in ICONS.items():
            store[name]["Iloc"] = pos


def verify(mount, archive, manual, test_folder):
    from ds_store import DSStore
    from mac_alias import Alias

    check(os.readlink(mount / "Applications") == "/Applications", "Missing Applications link")
    check(sha256(mount / GUIDE) == sha256(manual), "Guide differs")
    with DSStore.open(str(mount / ".DS_Store"), "r") as store:
        check(store["."]["bwsp"]["WindowBounds"] == BOUNDS, "Window size differs")
        check(store["."]["icvl"] == (b"type", b"icnv"), "Icon view missing")
        for name, pos in ICONS.items():
            check(store[name]["Iloc"] == pos, f"Icon position differs for {name}")
        bg = Alias.from_bytes(store["."]["icvp"]["backgroundImageAlias"])
        check(bg.target.cnid == (mount / ".background.tiff").stat().st_ino,
              "Background reference differs")
    # Exercise a real copy from the finished read-only volume to an isolated directory.
    run("ditto", mount / APP, test_folder / APP)
    files = links = programs = 0
    with zipfile.ZipFile(archive) as z:
        for info in z.infolist():
            if not info.filename.startswith(APP + "/") or info.is_dir():
                continue
            path = test_folder / info.filename
            if stat.S_ISLNK(info.external_attr >> 16):
                check(os.readlink(path) == z.read(info).decode() and path.exists(), str(path))
                links += 1
            else:
                with z.open(info) as src, path.open("rb") as dst:
                    for block in iter(lambda: src.read(1024 * 1024), b""):
                        check(dst.read(len(block)) == block, str(path))
                    check(not dst.read(1), str(path))
                files += 1
                if info.filename.endswith(".app/Contents/Info.plist"):
                    meta = plistlib.loads(z.read(info))
                    exe = path.parent / "MacOS" / meta["CFBundleExecutable"]
                    check(os.access(exe, os.X_OK), f"Missing execute bit on {exe}")
                    run("lipo", exe, "-verify_arch", "x86_64")
                    programs += 1
    check(files and links and programs, "Incomplete application")
    if os.uname().machine == "x86_64":
        exe = test_folder / APP / "Contents/MacOS" / APP.removesuffix(".app")
        result = subprocess.run([exe, "-p", "process.platform + '/' + process.arch"],
                                env={**os.environ, "ELECTRON_RUN_AS_NODE": "1"},
                                timeout=20, check=True, stdout=subprocess.PIPE)
        check(result.stdout.strip() == b"darwin/x64", "Intel runtime check failed")
        print("Copied runtime started in headless mode: darwin/x64")
    print(f"Read-only volume and copy passed: {files} files, {links} links, "
          f"{programs} Intel executables, Finder layout and PDF.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", type=Path, default=ROOT / "dist/Asher-Intel-Mac.zip")
    parser.add_argument("--manual", type=Path, default=ROOT / "dist/Asher实验室-用户使用手册.pdf")
    parser.add_argument("--sha256", help="Expected SHA-256 of the input ZIP")
    parser.add_argument("--output", type=Path, help="Destination directory, defaults to ZIP directory")
    args = parser.parse_args()
    check(sys.platform == "darwin", "Build the DMG on macOS")
    for wheel, expected in WHEELS.items():
        path = ROOT / ".dev/dmg-tools" / wheel
        check(sha256(path) == expected, f"Unexpected build dependency {wheel}")
        sys.path.insert(0, str(path))
    if args.sha256:
        check(sha256(args.archive) == args.sha256.lower(), "Unexpected ZIP digest")
    with zipfile.ZipFile(args.archive) as z:
        info = plistlib.loads(z.read(APP + "/Contents/Info.plist"))
        size = sum(entry.file_size for entry in z.infolist())
    version = info["CFBundleShortVersionString"]
    check(all(x.isdecimal() for x in version.split(".")), "Unexpected version")
    dest = (args.output or args.archive.parent).resolve() / f"Asher-{version}-Intel.dmg"
    check(not dest.exists(), f"Already exists: {dest}")
    with tempfile.TemporaryDirectory(dir=dest.parent, prefix=".Asher-build-") as folder:
        work = Path(folder)
        source = work / "source"
        print(f"Preparing Asher {version} from {args.archive.name}")
        run("ditto", "-x", "-k", args.archive, source)
        writable = work / "install.dmg"
        run("hdiutil", "create", "-size", f"{size // 1048576 + 240}m", "-fs", "HFS+",
            "-volname", VOLUME, writable)
        with mounted(writable) as mount:
            run("ditto", source / APP, mount / APP)
            (mount / "Applications").symlink_to("/Applications")
            shutil.copyfile(args.manual, mount / GUIDE)
            icon = source / APP / "Contents/Resources" / info["CFBundleIconFile"]
            shutil.copyfile(icon, mount / ".VolumeIcon.icns")
            if shutil.which("SetFile"):
                run("SetFile", "-a", "C", mount)
            layout(mount, ROOT / ".dev/dmg-assets")
        print("Compressing the image and checking the UDIF checksum")
        final = work / dest.name
        run("hdiutil", "convert", writable, "-format", "UDZO", "-imagekey", "zlib-level=7",
            "-o", final)
        run("hdiutil", "verify", final)
        with mounted(final, readonly=True) as mount:
            verify(mount, args.archive, args.manual, work / "copy-test")
        # Atomically publish only the validated image, without replacing existing files.
        os.link(final, dest)
    print(sha256(dest), dest.name)


if __name__ == "__main__":
    main()

