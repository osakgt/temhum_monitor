// 获取当前host，用于提供url以建立websocket
const host = window.location.host
// 从当前网址里获取设备id ,比如 https://127.0.0.1/equipmentId/3L0C87619Q9JA1A1，没有则为123456
var equipmentId = window.location.pathname.split("/")[2] || "3LOC87619Q9JA1A1"

// 创建websocket连接
const socket = new WebSocket('ws://'+host);
// 如果是部署到服务器并配置了SSL证书，应该使用wss协议 
// const socket = new WebSocket('wss://'+host);

// 如果建立连接
socket.onopen=function () {
  console.log("websocket connect!")
  var data = JSON.stringify({equipmentId:equipmentId})
  socket.send(data)
}

// 监听接收数据
socket.onmessage=function (msg) {
  console.log("-->",msg.data)
  try {
    // 将JSON字符串反转为JSON对象
    var data = JSON.parse(msg.data)
    data.forEach(function (d) {
      //将接收到的数据 更新到echart图表里
      updateMyChart(d.time,d.value)
    });
  } catch (error) {
    console.log('error:',error)
  }
}

socket.onclose=function () {
  console.log("websocket close.")
}

socket.onerror=function () {
  console.log("websocket error:",event)
}

function postData(equipmentId,actionString){
  // 发送控制指令
  if(!equipmentId){
    return console.log('没设备，不可发送指令')
  }
  var httpRequest = null;
  if (window.XMLHttpRequest) { // Mozilla, Safari, IE7+ ...
    httpRequest = new XMLHttpRequest();
  } else if (window.ActiveXObject) { // IE 6 and older
      httpRequest = new ActiveXObject("Microsoft.XMLHTTP");
  }
  var params = 'action='+actionString
  httpRequest.open('POST', '/led/'+equipmentId);
  httpRequest.setRequestHeader('Content-type', 'application/x-www-form-urlencoded');
  httpRequest.send(params);
}


function getHistory() {
  //获取历史数据
  var httpRequest = null;
  if (window.XMLHttpRequest) { // Mozilla, Safari, IE7+ ...
    httpRequest = new XMLHttpRequest();
  } else if (window.ActiveXObject) { // IE 6 and older
      httpRequest = new ActiveXObject("Microsoft.XMLHTTP");
  }

  httpRequest.onreadystatechange = ()=>{
    if( httpRequest.readyState === 4){
      // 4	DONE	下载操作已完成。
      const data = JSON.parse(httpRequest.responseText)
      console.log("history:",data)
      data.forEach((v)=>{
        updateMyChart(v.time,v.value)
      })
    }
  };

  httpRequest.open('GET', '/history/'+equipmentId);
  httpRequest.send();
}
getHistory()


function getEquipmentList() {
  // 获取设备列表打印出来方便调试
  var httpRequest = null;
  if (window.XMLHttpRequest) { // Mozilla, Safari, IE7+ ...
    httpRequest = new XMLHttpRequest();
  } else if (window.ActiveXObject) { // IE 6 and older
      httpRequest = new ActiveXObject("Microsoft.XMLHTTP");
  }

  httpRequest.onreadystatechange = ()=>{
    if( httpRequest.readyState === 4){
      // 4	DONE	下载操作已完成。
      console.log('设备列表：',JSON.parse(httpRequest.responseText))
    }
  };

  httpRequest.open('GET', '/equipment-list');
  httpRequest.send();
}

getEquipmentList()

const EQUIPMENT_ID = "3LOC87619Q9JA1A1"; // 你的设备序列号（和后端一致）
const REFRESH_INTERVAL = 5000; // 数据自动刷新间隔（5秒）
const HISTORY_LIMIT = 20; // 图表显示最近20条数据
let tempChart = null; // 温度图表实例
let humChart = null;  // 湿度图表实例
let tempModal = null; // 温度模态框实例
let humModal = null;  // 湿度模态框实例

document.addEventListener('DOMContentLoaded', () => {
  initModalAndCharts(); // 初始化模态框和图表
  fetchAndUpdateAll(); // 首次加载数据（卡片+图表）
  setInterval(fetchAndUpdateAll, REFRESH_INTERVAL); // 定时刷新

  // 窗口自适应
  window.addEventListener('resize', () => {
    tempChart && tempChart.resize();
    humChart && humChart.resize();
  });
});

// 1. 初始化模态框和ECharts（一次性完成）
function initModalAndCharts() {
  // 初始化模态框
  const tempModalEl = document.getElementById('tempChartModal');
  const humModalEl = document.getElementById('humChartModal');
  tempModal = new bootstrap.Modal(tempModalEl);
  humModal = new bootstrap.Modal(humModalEl);

  // 初始化ECharts（绑定容器）
  try {
    tempChart = echarts.init(document.getElementById('tempChart'));
    humChart = echarts.init(document.getElementById('humChart'));
    console.log('ECharts初始化成功');
  } catch (err) {
    console.error('ECharts初始化失败：', err);
  }

  // 模态框首次打开时，加载一次数据（避免空图表）
  tempModalEl.addEventListener('shown.bs.modal', () => {
    fetchAndRenderTempChart();
  });
  humModalEl.addEventListener('shown.bs.modal', () => {
    fetchAndRenderHumChart();
  });
}

// 2. 核心：获取新数据 → 更新卡片 → 同步更新打开的图表
async function fetchAndUpdateAll() {
  // 步骤1：获取最新1条数据（更新卡片）
  const latestData = await fetchData(`/api/latest-data?deviceId=${EQUIPMENT_ID}`);
  if (latestData) {
    updateCardData(latestData); // 更新温湿度卡片
  }

  // 步骤2：如果模态框是打开的，立即更新图表（核心优化）
  if (tempModal?._isShown) { // 温度模态框打开中
    await fetchAndRenderTempChart();
  }
  if (humModal?._isShown) { // 湿度模态框打开中
    await fetchAndRenderHumChart();
  }
}

// 3. 更新页面卡片数据
function updateCardData(data) {
  const { temperature, humidity, timestamp } = data;
  const timeStr = formatTime(timestamp);
  // 直接更新DOM元素内容
  document.getElementById('temperature').textContent = `${temperature.toFixed(2)}℃`;
  document.getElementById('temp-update-time').textContent = `最后更新：${timeStr}`;
  document.getElementById('humidity').textContent = `${humidity.toFixed(2)}%RH`;
  document.getElementById('hum-update-time').textContent = `最后更新：${timeStr}`;
}

// 4. 加载并渲染温度图表（每次都拉取最新历史数据）
async function fetchAndRenderTempChart() {
  // 每次都请求最新的20条历史数据（不缓存，确保实时）
  const historyData = await fetchData(`/api/history-data?deviceId=${EQUIPMENT_ID}&limit=${HISTORY_LIMIT}`);
  
  if (historyData && historyData.length > 0) {
    const { xData, tempData } = formatChartData(historyData);
    // ECharts配置（smooth: true 曲线）
    const option = {
      tooltip: { trigger: 'axis' },
      legend: { data: ['温度(℃)'], top: 0 },
      xAxis: {
        type: 'category',
        data: xData,
        axisLabel: { rotate: 45, interval: 0 }
      },
      yAxis: {
        type: 'value',
        min: Math.min(...tempData) - 2,
        max: Math.max(...tempData) + 2
      },
      series: [{
        name: '温度',
        type: 'line',
        data: tempData,
        itemStyle: { color: '#0d6efd' },
        lineStyle: { width: 2 },
        smooth: true, // 平滑曲线
        symbol: 'circle', // 显示数据点
        symbolSize: 6 // 数据点大小
      }]
    };
    tempChart.setOption(option, true); // 第二个参数true：强制刷新图表
  } else {
    // 无数据提示
    tempChart.setOption({
      graphic: [{
        type: 'text',
        left: 'center',
        top: 'center',
        text: '暂无历史数据',
        style: { fontSize: 16, color: '#999' }
      }]
    });
  }
}

// 5. 加载并渲染湿度图表（和温度图表逻辑一致）
async function fetchAndRenderHumChart() {
  const historyData = await fetchData(`/api/history-data?deviceId=${EQUIPMENT_ID}&limit=${HISTORY_LIMIT}`);
  
  if (historyData && historyData.length > 0) {
    const { xData, humData } = formatChartData(historyData);
    const option = {
      tooltip: { trigger: 'axis' },
      legend: { data: ['湿度(%RH)'], top: 0 },
      xAxis: {
        type: 'category',
        data: xData,
        axisLabel: { rotate: 45, interval: 0 }
      },
      yAxis: {
        type: 'value',
        min: Math.min(...humData) - 5,
        max: Math.max(...humData) + 5
      },
      series: [{
        name: '湿度',
        type: 'line',
        data: humData,
        itemStyle: { color: '#198754' },
        lineStyle: { width: 2 },
        smooth: true, // 平滑曲线
        symbol: 'circle',
        symbolSize: 6
      }]
    };
    humChart.setOption(option, true); // 强制刷新
  } else {
    humChart.setOption({
      graphic: [{
        type: 'text',
        left: 'center',
        top: 'center',
        text: '暂无历史数据',
        style: { fontSize: 16, color: '#999' }
      }]
    });
  }
}

// 6. 原生请求工具（无缓存，每次都发新请求）
async function fetchData(url) {
  try {
    const response = await fetch(url);
    const result = await response.json();
    return result.code === 200 ? result.data : null;
  } catch (err) {
    console.error('请求失败：', err);
    return null;
  }
}

// 7. 工具函数：格式化时间戳（YYYY-MM-DD HH:mm:ss）
function formatTime(timestamp) {
  const date = new Date(timestamp);
  const padZero = (num) => num.toString().padStart(2, '0');
  return `${date.getFullYear()}-${padZero(date.getMonth() + 1)}-${padZero(date.getDate())} ${padZero(date.getHours())}:${padZero(date.getMinutes())}:${padZero(date.getSeconds())}`;
}

// 8. 工具函数：格式化图表数据（按时间升序）
function formatChartData(data) {
  // 按时间排序（确保图表从左到右是时间先后）
  data.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  const xData = data.map(item => formatTime(item.timestamp).slice(11)); // 只显示时分秒
  const tempData = data.map(item => parseFloat(item.temperature.toFixed(2)));
  const humData = data.map(item => parseFloat(item.humidity.toFixed(2)));
  return { xData, tempData, humData };
}