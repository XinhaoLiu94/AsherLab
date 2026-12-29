'use strict';
// UI strings only. Never pass project names, code, paths or serial output through this table.
(function(root) {
const en=Object.fromEntries(`
Asher实验室|Asher Lab
显示或隐藏侧边栏|Show or hide sidebar
选择模式|Choose mode
趣味实验|Experiments
积木编程|Blocks
C 语言|C Code
我的作品|My Projects
连接开发板|Connect
家长设置|Parent Settings
实验清单|Experiments
新手指南|Quick Guide
保存作品|Save Project
运行到板子|Run on Board
效果预览|Preview
暂停预览|Pause preview
继续预览|Resume preview
调一调|Adjust
重置|Reset
从实验载入|Load Experiment
新建|New
预览积木|Try Blocks
停止预览|Stop Preview
取实验代码|From Experiment
取积木代码|From Blocks
引入彩灯组件|Include RGB library
C 语言编辑器|C code editor
本地 ESP-IDF 工程|Local ESP-IDF Project
将直接在这个目录编译，可在原编辑器里修改源文件。切换顶部模式返回Asher作品。|Builds run in this folder. Edit the source in your usual editor. Use the toolbar to return to your Asher projects.
Asher消息|Asher Tips
运行记录|Build Log
串口助手|Serial Monitor
打开串口|Open Port
关闭串口|Close Port
只编译|Build
清空|Clear
展开或收起|Expand or collapse
关闭|Close
闪闪小灯|Blink
你好，世界|Hello, World
电子骰子|Roll a Die
发射倒计时|Countdown
彩虹小灯|Rainbow LED
自由编程|C Editor
已有工程|Existing Project
让小灯一亮一灭，试试不同的节奏吧！|Make the LED blink in your own rhythm.
写一句话，让开发板在串口里向你打招呼。|Write a greeting for your board to send.
每次随机掷出一个数字，猜猜下一次是几？|Guess the next number before the die rolls.
从你选的数字开始，倒数到零就发射！|Pick a number and count down to liftoff.
选一种颜色，点亮一颗 WS2812 彩灯。|Choose a color for one WS2812 LED.
把积木拼在一起，给开发板下指令。|Snap blocks together to tell your board what to do.
在这里修改 C 代码，做一个自己的实验。|Edit the C code and make your own experiment.
在选定的目录中编译和写入。|Build and flash from the selected folder.
试试把亮灯时间调长、灭灯时间调短，看看小灯会怎么闪！|Try a longer on time and a shorter off time. How does the blink change?
在右边写一句话。写入板子后，在「串口助手」里也能读到它。|Type a message on the right. After you run it on the board, look for it in Serial Monitor.
每次掷骰子都可能不一样。把最大点数改成 2，就可以用它来猜正反面。|Set the number of sides to 2 and use the die like a coin toss.
每一步等待的时间越长，火箭发射就越慢。试试让它从 10 开始倒数。|Longer steps delay liftoff. Try starting at 10.
这个实验需要 WS2812 彩灯。经典 ESP32 的普通单色灯可以用「闪闪小灯」。|This needs a WS2812 RGB LED. For a regular LED on a classic ESP32, try Blink.
把左边的积木拖到启动积木下面，听到指令的板子会从上到下执行。1000 毫秒就是 1 秒。|Drag blocks under the start block. Your board reads them from top to bottom. 1000 ms is 1 second.
这是独立的 C 草稿。你可以直接编辑、保存和编译，或从实验和积木重新取代码。|This C draft is separate. Edit, save or build it here, or load fresh code from an experiment or blocks.
使用已有工程的构建脚本。先核对芯片型号，然后点击「只编译」试一试。|This uses your existing build scripts. Check the chip model and try Build first.
先给启动积木接上一块指令吧。|Snap a block under the start block first.
载入新代码？|Load new code?
这会替换当前的 C 草稿。需要保留的话，请先保存作品。|This replaces your C draft. Save it first if you want to keep it.
载入代码|Load Code
草稿最多可以写 10 万个字符。|Drafts can contain up to 100,000 characters.
已保留上次的积木。点「从实验载入」可以把当前实验变成积木。|Your blocks are still here. Click Load Experiment to turn your latest experiment into blocks.
亮灯时间|On time
灭灯时间|Off time
慢一点|Slow
刚刚好|Medium
快一点|Fast
我想说|My message
输入一句话|Enter a message
从几开始|Start at
最大点数|Sides
选一种颜色|Choose a color
亮度|Brightness
每步等待|Step time
间隔时间|Interval
秒|s
点|sides
小灯|LED
彩灯|RGB LED
红色|Red
橙色|Orange
黄色|Yellow
绿色|Green
蓝色|Blue
紫色|Purple
发射！|Liftoff!
彩灯亮了|RGB LED on
小灯亮了|LED on
小灯灭了|LED off
ESP32 和小灯的效果示意图|Illustration of an ESP32 and LED
作品名称|Project name
保存在这台电脑的「我的作品」中，可随时再打开。|Save locally in My Projects and open it again anytime.
保存|Save
导出 ESP-IDF 工程…|Export ESP-IDF Project…
给作品取个名字吧。|Give your project a name.
已保存到「我的作品」|Saved to My Projects.
导出完整工程请使用 Mac 应用。|Use the Mac app to export a complete project.
删除作品|Delete project
这里还没有作品。选一个喜欢的实验，点「保存作品」就能收藏起来。|No projects yet. Pick an experiment and click Save Project to keep it here.
打开本地 ESP-IDF 工程…|Open Local ESP-IDF Project…
将恢复保存时的芯片和灯脚设置，并替换这个模式下的草稿。|This restores the saved chip and LED settings and replaces the draft in this mode.
打开|Open
删除作品？|Delete project?
删除|Delete
请在 Mac 应用中打开本地工程。|Use the Mac app to open a local project.
1　先在屏幕上试|1   Try the preview
选「闪闪小灯」，拖动时间滑块。画面是效果示意，不是接线图。看不到板载灯时，可以先试「你好，世界」。|Choose Blink and move the sliders. The picture shows the effect only. Follow your board guide for wiring. If your board has no LED, try Hello, World.
2　把实验变成积木或 C|2   Explore blocks and C
切换到积木编程，点「从实验载入」。拖动、拼接积木，点「预览积木」。再切到 C 语言查看程序。修改后的 C 草稿会单独保留，无法反向转换成积木。|Open Blocks and click Load Experiment. Snap blocks together, then click Try Blocks. Open C Code to see the program. Edited C drafts stay separate and cannot be converted back to blocks.
3　让真板运行|3   Try your board
请家长在设置中检查 ESP-IDF。用 USB 数据线连上板子，关掉其他串口监视器，选择端口。点「运行到板子」会覆盖板上的程序。运行成功后点串口助手看输出。|Ask a parent to check ESP-IDF in Settings. Connect a USB data cable, close other serial monitors and choose the port. Run on Board replaces the current program. View messages in Serial Monitor.
已选串口|Port selected
选择 USB 串口|Choose a USB port
普通灯 · 高电平亮|Regular LED · Active high
普通灯 · 低电平亮|Regular LED · Active low
WS2812 彩灯|WS2812 RGB LED
ESP-IDF 环境|ESP-IDF environment
未找到安装|No installation found
选 SDK 目录…|SDK Folder…
选 EIM 配置…|EIM Config…
检查环境|Check Setup
当前为浏览器预览，连接、编译和写入请使用 Mac 应用。|Browser preview. Use the Mac app to connect, build and flash.
查看乐鑫安装指南|Open Espressif’s installation guide
开发板|Board
芯片型号|Chip
小灯类型|LED type
灯脚 GPIO|LED GPIO
串口速度|Baud rate
经典 ESP32 常用 GPIO 2，实际以板子说明为准。有些板子只有电源指示灯。仅选可信的 ESP-IDF 安装。修改灯脚后，手写 C 代码需同步修改。|Many classic ESP32 boards use GPIO 2. Check your board guide since some only have a power light. Choose a trusted ESP-IDF installation. Update handwritten C code if you change the pin.
完成|Done
请输入有效的 GPIO 编号。|Enter a valid GPIO number.
在 Mac 应用中才能选择开发环境。|Use the Mac app to choose an installation.
USB 串口|USB serial port
没有找到 USB 串口|No USB port found
刷新|Refresh
选择端口后可识别芯片。识别会重启开发板，灯脚仍需手动核对。|Choose a port to detect the chip. This resets the board. Check the LED pin separately.
未找到 ESP-IDF。请在家长设置里选择已有的安装。|No ESP-IDF found. Choose an installation in Parent Settings.
当前为浏览器预览。实体开发板请使用 Intel Mac 应用。|Browser preview. Use the Intel Mac app to connect your board.
使用所选端口|Use Port
识别芯片|Detect Chip
停止|Stop
请先等待上一步完成。|Wait for the current task to finish.
当前为浏览器预览，请使用 Mac 应用检查环境。|Use the Mac app to check your installation.
没有找到 ESP-IDF，请先选择 SDK 目录或 EIM 配置文件。|Choose an SDK folder or EIM configuration first.
先拼一块积木再运行吧。|Add a block before running.
请先写入 C 代码。|Write some C code first.
编译|Build
运行|Run
串口已关闭|Port closed
当前积木会被替换，需要保留请先保存作品。|This replaces your blocks. Save your project first to keep them.
载入积木|Load Blocks
新建积木？|Start new blocks?
当前积木会被替换。|This replaces your current blocks.
新建 C 草稿？|New C draft?
当前代码会被替换。|This replaces the current code.
编译、写入和环境检查的记录会显示在这里。|Build, flash and setup logs will appear here.
点击「打开串口」，就能看到开发板发来的消息。|Click Open Port to read messages from your board.
存储空间不足，请导出作品。|Storage is full. Export your project.
当开发板启动   %1|On start   %1
一直重复|Forever
只做一次|Once
把小灯 %1|Turn LED %1
点亮|on
熄灭|off
等待 %1 毫秒|Wait %1 ms
说 %1|Say %1
你好！|Hello!
掷骰子  最大 %1 点|Roll a die with %1 sides
重复 %1 次 %2|Repeat %1 times %2
从 %1 倒数  每步 %2 毫秒|Count from %1 every %2 ms
彩灯 %1  亮度 %2 %%|RGB %1 brightness %2 %%
重复积木最多套 10 层哦。|Nest up to 10 repeat blocks.
有积木还没接好。把它拼到启动积木下方，或拖回左侧删除。|Connect loose blocks under the start block or drag them left to remove them.
实验参数无效，请检查设置或恢复默认值。|Check the experiment settings or reset them.
手写的 C 代码不能自动转成积木。|Handwritten C cannot be converted to blocks.
关于Asher实验室|About Asher Lab
设置…|Settings…
隐藏|Hide
退出|Quit
文件|File
打开工程…|Open Project…
保存作品…|Save Project…
关闭窗口|Close Window
编辑|Edit
撤销|Undo
重做|Redo
剪切|Cut
复制|Copy
粘贴|Paste
全选|Select All
显示|View
切换侧边栏|Toggle Sidebar
连接开发板…|Connect Board…
运行或停止|Run or Stop
窗口|Window
最小化|Minimize
全屏|Full Screen
放大|Zoom In
缩小|Zoom Out
原始大小|Actual Size
帮助|Help
取消|Cancel
选择 EIM 的 eim_idf.json|Choose EIM’s eim_idf.json
选择受信任的 ESP-IDF 目录（含 export.sh）|Choose a trusted ESP-IDF folder containing export.sh
未找到 ESP-IDF，请检查所选路径。|No ESP-IDF installation was found at this location.
该安装已不可用|This installation is unavailable.
打开已有的 ESP-IDF 工程|Open an existing ESP-IDF project
请选择包含 CMakeLists.txt 的工程根目录。|Choose the project folder containing CMakeLists.txt.
只打开你信任的工程|Open only trusted projects
构建时会执行该工程的脚本并更新构建文件。|Building runs scripts from this project and updates its build files.
打开工程|Open Project
选择存放新工程的位置|Choose a folder for the new project
正在写入开发板|Flashing the board
现在停止可能让板子无法运行，需要重新写入。|Stopping now may leave the board unable to start until you flash it again.
仍然停止|Stop Anyway
请重新选择工程目录。|Select the project folder again.
写入会覆盖板子上原来的程序。请确认板子和端口正确，写入期间请勿拔线。|This replaces the program on the board. Check the board and port. Keep the cable connected until flashing finishes.
把程序写进这块开发板？|Flash the program to this board?
写入开发板|Flash Board
已取消写入|Flashing cancelled
未知请求|Unknown request
继续等待|Keep Waiting
停止并退出|Stop and Quit
任务还在运行，确定退出吗？|Quit while a task is running?
正在写入时，请等开发板写入完成。|Wait for flashing to finish before quitting.
错误的窗口|Invalid window
这个脚不适合经典 ESP32 小灯实验，请在设置中核对板载灯的 GPIO。|Check the LED pin in Settings. This GPIO is unavailable for the classic ESP32 LED experiment.
彩虹小灯需要一颗 WS2812。请让家长核对硬件后，在设置里选择「WS2812 彩灯」和数据脚。|Ask a parent to check your WS2812 LED, then select the LED type and data pin in Settings.
串口打不开。先关掉 VS Code 的串口监视器，检查 USB 线再试。|Cannot open the port. Close other serial monitors and check the USB cable.
没连上开发板。检查数据线，按住 BOOT 再点连接，连上后松开。|Check the USB data cable. Hold BOOT as you connect and release it when connected.
芯片型号和工程不一致。请检查设置和工程的 sdkconfig。|Chip mismatch. Check Settings and the project sdkconfig.
请检查网络与组件管理器。彩灯需要 led_strip 组件，详细信息见运行记录。|Check the network and component manager. RGB LEDs require led_strip. See Build Log.
工具环境不完整，请在家长设置中检查 ESP-IDF 安装。|Tools are missing. Check the ESP-IDF installation in Parent Settings.
这一步没有完成。展开运行记录可以看到详细原因。|This step failed. Expand Build Log for details.
已停止|Stopped
等待超时，请检查环境和 USB 连接。|Timed out. Check the setup and USB connection.
请先到家长设置中选择 ESP-IDF。|Choose ESP-IDF in Parent Settings first.
正在准备 ESP-IDF|Preparing ESP-IDF
ESP-IDF 环境没有激活，请在家长设置里重新选择。|Choose ESP-IDF again in Parent Settings to activate it.
请等当前任务完成或先点停止。|Wait for the current task or click Stop.
未知操作|Unknown action
请插入开发板并选择正确的 USB 串口。|Connect the board and select its USB port.
正在识别芯片|Detecting chip
未能确认芯片型号，请检查运行记录或手动选择。|Could not detect the chip. Check Build Log or select it manually.
波特率无效。|Invalid baud rate.
正在监听串口|Listening to serial port
串口已打开|Port opened
请选择芯片型号。|Choose a chip.
正在编译，第一次会久一些|Building. The first build takes longer.
开发板已断开，请重新连接。|Board disconnected. Reconnect it and try again.
正在写入，请保持 USB 连接|Flashing. Keep the USB cable connected.
写入成功，程序已启动！|Flash successful. Your program is running!
编译成功！|Build successful!
`.trim().split('\n').map(row=>row.split('|')));
function translate(value,language){
  if(language!=='en'||typeof value!=='string')return value;
  if(Object.hasOwn(en,value))return en[value];
  if(value.endsWith(' 已就绪'))return value.slice(0,-4)+' is ready';
  if(value.startsWith('已识别 '))return 'Detected '+value.slice(4);
  return value;
}
if(typeof module!=='undefined'){module.exports=translate;return}
const englishBlocks={...Blockly.Msg};
let chineseBlocks;
let language='zh';
try{if(localStorage.getItem('asher-language')==='en')language='en'}catch{}
function apply(lang){
  language=lang==='en'?'en':'zh';
  document.documentElement.lang=language==='en'?'en':'zh-CN';
  chineseBlocks ??= {...Blockly.Msg};
  Blockly.setLocale(language==='en'?englishBlocks:chineseBlocks);
  try{localStorage.setItem('asher-language',language)}catch{}
}
// Capture only literal labels from a template. Inputs, saved names, code,
// logs, and text sent by the board are left untouched.
function bind(container){
  const callbacks=[];
  const nodes=document.createTreeWalker(container,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);
  let node;
  while((node=nodes.nextNode())){
    if(node.nodeType===Node.TEXT_NODE){
      const text=node.textContent, key=text.trim();
      if(!Object.hasOwn(en,key)||node.parentElement.closest('[data-work] span,pre,textarea,script,#kit,#ports'))continue;
      const current=node;
      callbacks.push(()=>current.textContent=text.replace(key,translate(key,language)));
    }else{
      const current=node;
      for(const attr of ['title','aria-label','placeholder']){
        const key=node.getAttribute(attr);
        if(key&&Object.hasOwn(en,key))callbacks.push(()=>current.setAttribute(attr,translate(key,language)));
      }
    }
  }
  const update=()=>callbacks.forEach(fn=>fn());
  update();
  return update;
}
root.Locale={apply,bind,get lang(){return language}};
root.tr=text=>translate(text,language);
root.bilingual=(zh,english)=>language==='en'?english:zh;
})(globalThis);
