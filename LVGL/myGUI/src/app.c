#include "app.h"
/*------------变量声明-----------------*/
static const char * btnm_2X2[] = {"1","2","\n",
								  "3","4",""};
static const char * btnm_1X4[] = {"1","2","3","4",""};

static lv_chart_series_t * SpO2_series;
static lv_obj_t * main_screen;
static lv_obj_t * SpO2_screen;
static lv_obj_t * play_icon;
static lv_anim_t record;
static uint8_t is_pause;
/*-------------------------------------------------------------------*/

/*------------函数声明-----------------*/
static void build_SpO2_screen();

/*-------------------------------------------------------------------*/

/*矩阵按键1回调函数*/
static void btnm1_event_cb(lv_event_t *e)
{
	lv_event_code_t code = lv_event_get_code(e);
	lv_obj_t * obj = lv_event_get_target(e);
	if(code == LV_EVENT_CLICKED)
	{
		uint16_t id = lv_btnmatrix_get_selected_btn(obj);
		if(id == 1)
			lv_scr_load(SpO2_screen);
	}
	
}

/*矩阵按键2回调函数*/
static void btnm2_event_cb(lv_event_t *e)
{
	lv_event_code_t code = lv_event_get_code(e);
	lv_obj_t * obj = lv_event_get_target(e);
	if(code == LV_EVENT_CLICKED)
	{
		uint16_t id = lv_btnmatrix_get_selected_btn(obj);
//		lv_scr_load();
	}
	
}

/*OX图表回调函数*/
static void SpO2_chart_event_cb(lv_event_t *e)
{
	lv_event_code_t code = lv_event_get_code(e);
	lv_obj_t * chart = lv_event_get_target(e);
	
	if(code == LV_EVENT_VALUE_CHANGED)
		lv_obj_invalidate(chart);
	if(code == LV_EVENT_REFR_EXT_DRAW_SIZE)
	{
		int32_t *s = (int32_t *)lv_event_get_param(e);
		*s = LV_MAX(*s,20);
	}
}

/*音乐界面播放按钮的回调函数*/
static void btn_play_event_cb(lv_event_t *e)
{
	lv_event_code_t code = lv_event_get_code(e);
	if(code == LV_EVENT_CLICKED)
	{
		if(is_pause)
			lv_label_set_text(play_icon,LV_SYMBOL_PLAY);
		else
			lv_label_set_text(play_icon,LV_SYMBOL_PAUSE);
	}
}

static void build_main_screen()
{	
	main_screen = lv_obj_create(NULL);
	
	lv_obj_t * btn_weather = lv_btn_create(lv_scr_act()); 
	lv_obj_align(btn_weather,LV_ALIGN_BOTTOM_LEFT,10,-10);
	lv_obj_set_size(btn_weather,100,100);
	
	lv_obj_t * label_weather = lv_label_create(lv_scr_act());
	lv_obj_align_to(label_weather,btn_weather,LV_ALIGN_CENTER,0,0);
	lv_label_set_text(label_weather,"");
	
	lv_obj_t * label_time = lv_label_create(lv_scr_act());
	lv_obj_align(label_time,LV_ALIGN_TOP_LEFT,10,10);
	lv_obj_set_size(label_time,70,30);
	
	lv_obj_t * btnm1 = lv_btnmatrix_create(lv_scr_act());
	lv_obj_align(btnm1,LV_ALIGN_TOP_RIGHT,-10,50);
	lv_obj_set_size(btnm1,150,100);
	lv_btnmatrix_set_map(btnm1,btnm_2X2);
	uint8_t i;
	for(i = 0 ;i<4;i++)
		lv_btnmatrix_set_btn_ctrl(btnm1,i, LV_BTNMATRIX_CTRL_CHECKABLE);
	lv_obj_add_event_cb(btnm1,btnm1_event_cb,LV_EVENT_CLICKED,NULL);
	
	lv_obj_t * btnm2 = lv_btnmatrix_create(lv_scr_act());
	lv_obj_align(btnm2,LV_ALIGN_BOTTOM_RIGHT,-10,-10);
	lv_obj_set_size(btnm2,150,50);
	lv_btnmatrix_set_map(btnm2,btnm_1X4);
	for(i = 0 ;i<4;i++)
		lv_btnmatrix_set_btn_ctrl(btnm2,i, LV_BTNMATRIX_CTRL_CHECKABLE);	
	lv_obj_add_event_cb(btnm2,btnm2_event_cb,LV_EVENT_CLICKED,NULL);
		
	lv_obj_t * label_battery = lv_label_create(lv_scr_act());
	lv_obj_set_size(label_battery,30,30);
	lv_obj_set_align(label_battery,LV_ALIGN_TOP_RIGHT);
	lv_label_set_text(label_battery,LV_SYMBOL_BATTERY_3);
}

static void build_SpO2_screen()		//血氧界面
{
	SpO2_screen = lv_obj_create(NULL);
	
	lv_obj_t * title_label = lv_label_create(lv_scr_act());
	lv_obj_align(title_label,LV_ALIGN_TOP_MID,5,5);
	lv_obj_set_size(title_label,30,10);
	
	lv_obj_t * SpO2_value = lv_label_create(lv_scr_act());
	lv_obj_align(SpO2_value,LV_ALIGN_BOTTOM_LEFT,10,-10);
	lv_obj_set_size(SpO2_value,30,30);
	
	lv_obj_t * chart = lv_chart_create(lv_scr_act());
	lv_obj_set_size(chart,300,160);
	lv_obj_set_style_pad_column(chart,4,0);		//控制列间距
	lv_obj_align(chart,LV_ALIGN_TOP_LEFT,10,25);
	lv_chart_set_type(chart,LV_CHART_TYPE_LINE);	//设置图表类型
	lv_obj_add_event_cb(chart,SpO2_chart_event_cb,LV_EVENT_ALL,NULL);
	lv_obj_refresh_ext_draw_size(chart);
	lv_chart_set_range(chart,LV_CHART_AXIS_PRIMARY_Y,50,100);
	lv_chart_set_range(chart,LV_CHART_AXIS_PRIMARY_X,0,24);
	lv_chart_set_div_line_count(chart,3,6);
	lv_chart_set_update_mode(chart,LV_CHART_UPDATE_MODE_CIRCULAR);		//设置更新模式
	SpO2_series = lv_chart_add_series(chart,lv_palette_main(LV_PALETTE_RED),LV_CHART_AXIS_PRIMARY_Y);
	uint32_t i;
	for(i=0;i<23;i++)
	{
		lv_chart_set_next_value(chart,SpO2_series,lv_rand(50,100));
	}
	
}

static void build_music_screen()
{
	lv_anim_init(&record);
//	lv_anim_set_var(record,)	//关联图片对象
	lv_anim_set_exec_cb(&record,(lv_anim_exec_xcb_t)lv_img_set_angle);
	lv_anim_set_values(&record,0,3600);
	lv_anim_set_time(&record,10000);
	lv_anim_set_repeat_count(&record,LV_ANIM_REPEAT_INFINITE);
	lv_anim_start(&record);
	
	lv_obj_t * btn_play = lv_btn_create(lv_scr_act());
	lv_obj_align(btn_play,LV_ALIGN_TOP_RIGHT,-50,80);
	lv_obj_set_size(btn_play,30,30);
	
	play_icon = lv_label_create(btn_play);	//设置按钮图标
	lv_label_set_text(play_icon,LV_SYMBOL_PLAY);
	lv_obj_center(play_icon);
	lv_obj_add_event_cb(btn_play,btn_play_event_cb,LV_EVENT_CLICKED,NULL);
	
	is_pause = 0;
	
	
}
void app_init(void)
{
	build_main_screen();
	build_SpO2_screen();
	lv_scr_load(main_screen);
}

