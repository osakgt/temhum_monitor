#include "main.h"
#include "usart.h"

#if 0
/*主程序*/
uint8_t buffer[5];
float t,h;
uint16_t dht_count;
volatile uint8_t State;
int main(void)
{
	NVIC_PriorityGroupConfig(NVIC_PriorityGroup_2);//设置系统中断优先级分组2
	delay_init(168);     //初始化延时函数

	LCD_Init();
	TP_Init();
	LED_Init();
	USART1_Init();
	DHT_Start();
	TIM2_Init(999,83);
	TIM3_Init(999,83);

	lv_init();
	lv_port_disp_init();
	lv_port_indev_init();
	
	TIM2_Start();
	TIM3_Start();
//	Tcp_Init();
	app_init();
	while(1)
	{
//		lv_task_handler();
//		
//		if(DHT_ReadData(buffer) == 0)
//		{
//			h = buffer[0] + buffer[1] / 10.0;
//			t = buffer[2] + buffer[3] / 10.0;
//			Tcp_Data_Send(t,h);

//		}
		delay_ms(1);
		static uint8_t msLVGL=0;
		if(msLVGL++>=5)
		{
			lv_timer_handler();
			msLVGL=0;
		}
		if(State)
		{
			if(DHT_ReadData(buffer)==0)
			{
				h = buffer[0] + buffer[1] / 10.0;
				t = buffer[2] + buffer[3] / 10.0;
//				Tcp_Data_Send(t,h);
				USART_SendString(USART6,"send OK");
			}
		}
	}

}

void TIM3_IRQHandler(void)
{
    if (TIM_GetITStatus(TIM3, TIM_IT_Update) != RESET) {
		if(dht_count++>=1000)
		{
			dht_count = 0;
			State != State;
		}
		TIM_ClearITPendingBit(TIM3, TIM_IT_Update);  // 清除中断标志位
	}
    
}

void TIM2_IRQHandler(void) {
    // 检查是否为更新中断
    if (TIM_GetITStatus(TIM2, TIM_IT_Update) != RESET) {
        lv_tick_inc(1);
        static uint16_t ledtime=0;
		ledtime++;
		if(ledtime>=500)
		{
			GPIO_ToggleBits(GPIOF,GPIO_Pin_9);
			ledtime=0;
		}
		TIM_ClearITPendingBit(TIM2, TIM_IT_Update);  // 清除中断标志位
    }
}

#endif

#if 0
/*测试程序*/	
int main(void)
{	
	NVIC_PriorityGroupConfig(NVIC_PriorityGroup_2);//设置系统中断优先级分组2
	delay_init(168);     //初始化延时函数
	LCD_Init();	   //液晶屏初始化
	LED_Init();
	USART1_Init();
	TIM2_Init(999,83);
	TIM2_Start();
  //循环测试
	while(1)
	{
//		delay_ms(500);
//		main_test(); 		//测试主界面
//		Test_Read();     //读ID和颜色值测试
//		Test_Color();  		//简单刷屏填充测试
//		Test_FillRec();		//GUI矩形绘图测试
//		Test_Circle(); 		//GUI画圆测试
//		Test_Triangle();    //GUI三角形绘图测试
//		English_Font_test();//英文字体示例测试
//		Chinese_Font_test();//中文字体示例测试
//		Pic_test();			//图片显示示例测试
//		Rotate_Test();   //旋转显示测试
		//如果不带触摸，或者不需要触摸功能，请注释掉下面触摸屏测试项
		Touch_Test();		//触摸屏手写测试  
	}
}

#endif

#if 0
/*串口测试*/

int main(void)
{
	delay_init(168);     //初始化延时函数
	USART1_Init();
	uint16_t t =12;
	while(1)
	{
		USART_SendString(USART6,"Hello World\r\n");
		delay_ms(1000);
		printf("%d\r\n",t);
		delay_ms(1000);
		
	}

}
#endif

#if 1
/*温湿度读取测试*/

uint8_t buffer[5];
float t,h;
int main(void)
{	
	NVIC_PriorityGroupConfig(NVIC_PriorityGroup_2);//设置系统中断优先级分组2
	delay_init(168);     //初始化延时函数
	DHT_Start();
	USART1_Init();
  //循环测试
	while(1)
	{	
		if(DHT_ReadData(buffer) == 0)
		{
			h = buffer[0] + buffer[1] / 10.0;
			t = buffer[2] + buffer[3] / 10.0;
			printf("Temp: %05.2f\r\n",t);
			printf("Humdity: %05.2f%%\r\n",h);
			delay_ms(1000);

		}
	}
}

#endif

#if 0
/*lvgl测试*/


int main(void)
{
	NVIC_PriorityGroupConfig(NVIC_PriorityGroup_2);//设置系统中断优先级分组2
	delay_init(168);     //初始化延时函数

	LCD_Init();
	TP_Init();
	TIM2_Init(999,83);
	USART1_Init();

	lv_init();
	lv_port_disp_init();
	lv_port_indev_init();
	
	TIM2_Start();
	USART_SendString(USART1,"lv_init_complete");
	app_init();
	while(1)
	{
		delay_ms(1);
		static uint8_t msLVGL=0;
		if(msLVGL++>=5)
		{
			lv_timer_handler();
			msLVGL=0;
		}
		
	}
	

}

void TIM2_IRQHandler(void) {
    // 检查是否为更新中断
    if (TIM_GetITStatus(TIM2, TIM_IT_Update) != RESET) {
        lv_tick_inc(1);
//        static uint16_t ledtime=0;
//		ledtime++;
//		if(ledtime>=500)
//		{
//			GPIO_ToggleBits(GPIOF,GPIO_Pin_9);
//			ledtime=0;
//		}
		TIM_ClearITPendingBit(TIM2, TIM_IT_Update);  // 清除中断标志位
    }
}

#endif

#if 0
/*WIFI模块测试*/

uint8_t buffer[5];
float t,h;
int main(void)
{	
	NVIC_PriorityGroupConfig(NVIC_PriorityGroup_2);//设置系统中断优先级分组2
	delay_init(168);     //初始化延时函数
	DHT_Start();
	USART1_Init();
	USART_SendString(USART6,"串口6初始化完成，等待ESP返回数据...\r\n");
	Tcp_Init();
//	TCP_Connect();
	while(1)
	{	

		if(DHT_ReadData(buffer) == 0)
		{
			h = buffer[0] + buffer[1] / 10.0;
			t = buffer[2] + buffer[3] / 10.0;
			delay_ms(1000);
			Tcp_Data_Send(t,h);

		}
	}
}
#endif
