// Shared by the editor, the offline preview and the desktop build process.
(function (scope) {
  'use strict';
  const lessons = {
    blink: {title:'闪闪小灯', hint:'让小灯一亮一灭，试试不同的节奏吧！', defaults:{on:500, off:500}},
    say: {title:'你好，世界', hint:'写一句话，让开发板在串口里向你打招呼。', defaults:{words:'你好，世界！', wait:1000}},
    dice: {title:'电子骰子', hint:'每次随机掷出一个数字，猜猜下一次是几？', defaults:{faces:6, wait:1500}},
    timer: {title:'发射倒计时', hint:'从你选的数字开始，倒数到零就发射！', defaults:{start:5, wait:1000}},
    color: {title:'彩虹小灯', hint:'选一种颜色，点亮一颗 WS2812 彩灯。', defaults:{color:'#ff725c', level:25}},
    blocks: {title:'积木编程',hint:'把积木拼在一起，给开发板下指令。',defaults:{}},
    code: {title:'自由编程', hint:'在这里修改 C 代码，做一个自己的实验。', defaults:{source:'', strip:false}},
  };
  const targets = {esp32:'ESP32', esp32s2:'ESP32-S2', esp32s3:'ESP32-S3', esp32c2:'ESP32-C2', esp32c3:'ESP32-C3', esp32c5:'ESP32-C5', esp32c6:'ESP32-C6', esp32h2:'ESP32-H2', esp32p4:'ESP32-P4'};
  const pins = {esp32:2,esp32s2:18,esp32s3:48,esp32c2:8,esp32c3:8,esp32c5:27,esp32c6:8,esp32h2:8,esp32p4:2};
  function ledDefaults(target) {
    return {pin:pins[target], kind:['esp32s3','esp32c3','esp32c6','esp32h2'].includes(target) ? 'rgb' : 'high'};
  }
  function check(ok) {
    if (!ok) throw Error('实验参数无效，请检查设置或恢复默认值。');
  }
  function range(n, min, max) { check(Number.isInteger(n) && n >= min && n <= max) }
  function validate({lesson, params:p, led, target}) {
    check(Object.hasOwn(lessons,lesson) && Object.hasOwn(targets,target));
    check(p && led && ['low','high','rgb'].includes(led.kind));
    range(led.pin,0,54);
    switch (lesson) {
      case 'blink': range(p.on,100,3000); range(p.off,100,3000); break;
      case 'color': check(/^#[\da-fA-F]{6}$/.test(p.color)); range(p.level,1,100); break;
      case 'blocks': check(typeof p.loop==='boolean'); visit(p.steps); break;
      case 'code': check(typeof p.source==='string' && p.source.length<=100000 && typeof p.strip==='boolean'); break;
      default:
        range(p.wait,300,5000);
        if (lesson==='say') check(typeof p.words==='string' && p.words.length<=64);
        if (lesson==='dice') range(p.faces,2,6);
        if (lesson==='timer') range(p.start,2,20);
    }
  }

  function visit(steps, callback=()=>{}, depth=0, count={n:0}) {
    check(Array.isArray(steps) && depth<=10);
    for(const s of steps) {
      check(++count.n<=200);
      switch(s.op) {
        case 'light': check(typeof s.on==='boolean'); break;
        case 'wait': range(s.ms,50,10000); break;
        case 'say': check(typeof s.words==='string' && s.words.length<=128); break;
        case 'dice': range(s.faces,2,6); break;
        case 'timer': range(s.start,2,20); range(s.wait,300,5000); break;
        case 'color': check(/^#[\da-fA-F]{6}$/.test(s.color)); range(s.level,1,100); break;
        case 'repeat': range(s.n,1,100); visit(s.body,callback,depth+1,count); break;
        default: check(false);
      }
      callback(s);
    }
  }
  function program({lesson,params:p}) {
    switch(lesson) {
      case 'blocks': return p;
      case 'blink': return {loop:true,steps:[{op:'light',on:true},{op:'wait',ms:p.on},{op:'light',on:false},{op:'wait',ms:p.off}]};
      case 'color': return {loop:false, steps:[{op:'color',...p}]};
      case 'timer': return {loop:true,steps:[{op:'timer',...p},{op:'wait',ms:2000}]};
      case 'say': return {loop:true,steps:[{op:'say',words:p.words},{op:'wait',ms:p.wait}]};
      case 'dice': return {loop:true,steps:[{op:'dice',faces:p.faces},{op:'wait',ms:p.wait}]};
      default: throw Error('手写的 C 代码不能自动转成积木。');
    }
  }
  function features(project) {
    const flags=new Set();
    if(project.lesson!=='code') visit(program(project).steps, s=>flags.add(s.op));
    return flags;
  }
  function needsStrip(project) {
    if(project.lesson==='code') return project.params.strip;
    const flags=features(project);
    return flags.has('color') || (flags.has('light') && project.led.kind==='rgb');
  }
  function generate(project) {
    validate(project);
    const {lesson,params:p,led} = project;
    if (lesson==='code') return p.source;
    const flags=features(project), rgb=needsStrip(project);
    const english=project.language==='en';
    const {loop,steps}=program(project);
    const lines = ['#include <stdio.h>','#include "freertos/FreeRTOS.h"','#include "freertos/task.h"'];
    const hasLed=rgb || flags.has('light');
    if(flags.has('dice')) lines.push('#include "esp_random.h"');
    if(hasLed) lines.push('#include "esp_err.h"','#include "driver/gpio.h"');
    if(rgb) lines.push('#include "led_strip.h"');
    if(hasLed) lines.push('', '#define LED_PIN '+led.pin);
    lines.push('','void app_main(void)','{');
    let depth=1;
    const emit = (...l)=>lines.push(...l.map(t=>t?'    '.repeat(depth)+t:''));
    const pause = n => 'vTaskDelay(pdMS_TO_TICKS(' + n + '));';
    if(hasLed) {
      emit(english?'// Check that this pin supports output':'// 检查灯脚能不能输出信号','if (!GPIO_IS_VALID_OUTPUT_GPIO(LED_PIN)) {',
        english?'    puts("Check the GPIO setting");':'    puts("请检查 GPIO 设置");','    return;','}');
      if(rgb) {
        emit(english?'// Initialize one WS2812 RGB LED':'// 初始化一颗 WS2812 彩灯',
          'led_strip_handle_t led;',
          'led_strip_config_t cfg = { .strip_gpio_num = LED_PIN, .max_leds = 1 };',
          'led_strip_rmt_config_t rmt = { .resolution_hz = 10000000 };',
          'ESP_ERROR_CHECK(led_strip_new_rmt_device(&cfg, &rmt, &led));','');
      } else emit('ESP_ERROR_CHECK(gpio_reset_pin(LED_PIN));','ESP_ERROR_CHECK(gpio_set_direction(LED_PIN, GPIO_MODE_OUTPUT));','');
    }
    const pixel=values=>emit('ESP_ERROR_CHECK(led_strip_set_pixel(led, 0, '+values+'));','ESP_ERROR_CHECK(led_strip_refresh(led));');
    function sequence(list) {
      for (const s of list) {
        switch(s.op) {
          case 'light':
            if(rgb && s.on) pixel('32, 20, 2');
            else if(rgb) emit('ESP_ERROR_CHECK(led_strip_clear(led));');
            else emit('ESP_ERROR_CHECK(gpio_set_level(LED_PIN, '+Number(s.on !== (led.kind==='low'))+'));');
            emit('puts("'+(english?(s.on?'LED on':'LED off'):(s.on?'小灯亮了':'小灯灭了'))+'");'); break;
          case 'color':
            pixel(s.color.slice(1).match(/../g).map(h=>Math.round(parseInt(h,16)*s.level/100)).join(', '));
            emit(english?'puts("RGB LED on");':'puts("彩灯已点亮");'); break;
          case 'wait': emit(pause(s.ms)); break;
          case 'say':
            emit('puts("'+s.words.replace(/[\x00-\x1f]/g,' ').replace(/["\\?]/g, c=>'\\'+c)+'");'); break;
          case 'dice':
            emit('printf("'+(english?'Rolled %d!':'掷出了 %d 点！')+'\\n", 1 + (int)(esp_random() % '+s.faces+'));'); break;
          case 'timer':
            emit('for (int n = '+s.start+'; n > 0; n--) {','    printf("%d...\\n", n);','    '+pause(s.wait),'}',english?'puts("Liftoff!");':'puts("发射！");'); break;
          case 'repeat':
            emit('for (int i'+depth+' = 0; i'+depth+' < '+s.n+'; i'+depth+'++) {');
            depth++; sequence(s.body); depth--; emit('}'); break;
        }
      }
      if(!list.some(s=>['wait','timer'].includes(s.op))) emit('vTaskDelay(1);  // '+(english?'Let other tasks run':'让其他任务也有机会运行'));
    }
    if(loop) {emit('while (1) {'); depth++}
    sequence(steps);
    if(loop) {depth--; emit('}')}
    lines.push('}','');
    return lines.join('\n');
  }
  function files(p) {
    const result = {
      'CMakeLists.txt':'cmake_minimum_required(VERSION 3.16)\ninclude($ENV{IDF_PATH}/tools/cmake/project.cmake)\nproject(sprout)\n',
      'sdkconfig.defaults':'CONFIG_IDF_TARGET="'+p.target+'"\n',
      'main/CMakeLists.txt':'idf_component_register(SRCS "main.c" INCLUDE_DIRS ".")\n',
      'main/main.c':generate(p)
    };
    if (needsStrip(p)) result['main/idf_component.yml']='dependencies:\n  espressif/led_strip: "^3.0.2"\n';
    return result;
  }
  const api={lessons,targets,features,program,ledDefaults,validate,generate,files,needsStrip};
  if(typeof module!=='undefined') module.exports=api;
  else scope.Sprout=api;
})(globalThis);
