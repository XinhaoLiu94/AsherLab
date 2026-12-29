"""Build the Intel Mac ZIP without extracting any Unix symlinks on Windows."""
import copy
import hashlib
import json
import os
from pathlib import Path
import plistlib
import posixpath
import stat
import struct
import zipfile

ROOT = Path(__file__).resolve().parents[1]
os.chdir(ROOT)
VERSION = "43.10.1"
RUNTIME_HASH = "e858eedb493d9280a51c17bfb29c37416a22a702d61519adce85d3bd0ead6089"
RUNTIME = Path(f".dev/electron-v{VERSION}-darwin-x64.zip")
PRODUCT = "Asher实验室"
BUNDLE = PRODUCT + ".app/"
RESOURCE = BUNDLE + "Contents/Resources/"
APP = RESOURCE + "app/"
OUT = Path("dist/Asher-Intel-Mac.zip")
BUNDLE_ID = "cn.sproutlab.esp"
META = json.loads(Path("package.json").read_text("utf-8"))


def add(z, name, data):
    info = zipfile.ZipInfo(name)
    info.create_system = 3
    info.external_attr = 0o100644 << 16
    z.writestr(info, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=7)


def build():
    assert hashlib.sha256(RUNTIME.read_bytes()).hexdigest() == RUNTIME_HASH
    OUT.parent.mkdir(exist_ok=True)
    with zipfile.ZipFile(RUNTIME) as source, zipfile.ZipFile(OUT, "w") as dest:
        for original in source.infolist():
            info = copy.copy(original)
            name = info.filename
            if name.endswith("default_app.asar") or name == "version":
                continue
            data = source.read(original)
            if not name.startswith("Electron.app/"):
                if name.startswith("LICENSE"):
                    add(dest, RESOURCE + name, data)
                continue
            if name == "Electron.app/Contents/Info.plist":
                plist = plistlib.loads(data)
                for key in list(plist):
                    if key.endswith("UsageDescription") or key == "ElectronAsarIntegrity":
                        del plist[key]
                plist.update(
                    CFBundleName=PRODUCT, CFBundleDisplayName=PRODUCT,
                    CFBundleIdentifier=BUNDLE_ID, CFBundleExecutable=PRODUCT,
                    CFBundleShortVersionString=META["version"], CFBundleVersion=META["version"],
                    LSApplicationCategoryType="public.app-category.education",
                    CFBundleIconFile="sprout.icns", CFBundleDevelopmentRegion="zh_CN",
                )
                data = plistlib.dumps(plist)
            elif "Electron Helper" in name and name.endswith("/Info.plist"):
                plist = plistlib.loads(data)
                helper = name.split("/")[-3].removesuffix(".app").replace("Electron", PRODUCT)
                plist["CFBundleName"] = plist["CFBundleExecutable"] = helper
                suffix = helper.split("(")[-1][:-1].lower() if "(" in helper else "main"
                plist["CFBundleIdentifier"] = BUNDLE_ID + ".helper." + suffix
                data = plistlib.dumps(plist)
            elif name.endswith("Resources/electron.icns"):
                data = Path("scripts/sprout.icns").read_bytes()
                name = name.replace("electron.icns", "sprout.icns")
            # The Framework name and its install name must stay as shipped.
            info.filename = name.replace("Electron.app/", BUNDLE, 1).replace(
                "Electron Helper", PRODUCT + " Helper").replace("/MacOS/Electron", "/MacOS/" + PRODUCT)
            dest.writestr(info, data)
        add(dest, APP + "package.json", json.dumps({k: META[k] for k in ("name", "version", "productName", "main")}))
        for file in sorted(Path("src").rglob("*")):
            if file.is_file():
                add(dest, APP + file.as_posix(), file.read_bytes())
        add(dest, "先读我.txt", Path("快速开始.txt").read_bytes())
        add(dest, "Asher实验室-用户使用手册.pdf", Path("dist/Asher实验室-用户使用手册.pdf").read_bytes())


def verify():
    with zipfile.ZipFile(OUT) as z:
        names = set(z.namelist())
        assert len(names) == len(z.infolist())
        assert z.testzip() is None
        plist = plistlib.loads(z.read(BUNDLE + "Contents/Info.plist"))
        assert plist["LSMinimumSystemVersion"] == "12.0"
        assert RESOURCE + plist["CFBundleIconFile"] in names
        for suffix in ("", " (GPU)", " (Renderer)", " (Plugin)"):
            helper = plist["CFBundleName"] + " Helper" + suffix
            assert BUNDLE + f"Contents/Frameworks/{helper}.app/Contents/MacOS/{helper}" in names
        assert APP + json.loads(z.read(APP + "package.json"))["main"] in names
        assert APP + "src/ui/vendor/blockly/blockly_compressed.js" in names
        assert z.read("Asher实验室-用户使用手册.pdf").startswith(b"%PDF-")
        links = 0
        mains = 0
        for info in z.infolist():
            name = info.filename
            if stat.S_ISLNK(info.external_attr >> 16):
                target = z.read(info).decode()
                assert not target.startswith("/")
                link = posixpath.normpath(posixpath.join(posixpath.dirname(name), target))
                # Some framework paths go through the Versions/Current symlink.
                link = link.replace("/Versions/Current/", "/Versions/A/")
                assert link in names or link + "/" in names, (name, link)
                links += 1
            if name.endswith(".app/Contents/Info.plist"):
                meta = plistlib.loads(z.read(info))
                exe = name.removesuffix("Info.plist") + "MacOS/" + meta["CFBundleExecutable"]
                assert (z.getinfo(exe).external_attr >> 16) & 0o111
                magic, cpu = struct.unpack("<II", z.read(exe)[:8])
                assert magic == 0xfeedfacf and cpu == 0x1000007
                mains += 1
        assert links and mains == 5
        print(f"Verified x86_64 macOS {plist['LSMinimumSystemVersion']}+, {links} links, {mains} executables, {len(names)} entries")
    print(OUT, OUT.stat().st_size, hashlib.sha256(OUT.read_bytes()).hexdigest())


if __name__ == "__main__":
    build()
    verify()

