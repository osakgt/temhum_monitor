#ifndef _APP_H
#define _APP_H

#include "lvgl.h"
#include "stm32f4xx.h"
#include "usart.h"
//#include "lv_textarea.h"
// 对外暴露的函数
void app_init(void);
void app_serial_append_text(const char * txt); // 供 main.c 调用，用于显示接收到的串口数据

#endif
