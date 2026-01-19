const net = require('net');
const IP = "127.0.0.1"
const DEVICE_ID = '3LOC87619Q9JA1A1'; // 设备序列号
const PORT = 9003;
let client = new net.Socket();

function init() {
  client.connect(PORT, IP, function() {
    console.log(`已连接到TCP服务器 ${IP}:${PORT}`);
    // 发送设备id
    client.write(DEVICE_ID);
    setInterval(sendSensorData, 3000);
  });

  function generateRandomData() {
    const temperature = (Math.random() * 25 + 10).toFixed(2);
    const humidity = (Math.random() * 40 + 30).toFixed(2);
    return { temperature, humidity };
  }
  
  // 阶段2：认证成功后，定时发送温湿度数据
  function sendSensorData() {
    const { temperature, humidity } = generateRandomData();
    const data = `#${temperature},${humidity}#\r\n`;
    client.write(data);
    console.log(`发送温湿度数据：${data.trim()}`);
  }

  client.on('data', function(data) {
    console.log('tcp-client received: ' + data);
  });
  
  client.on('close', function() {
    console.log('Connection closed.');
  });

  client.on('error',(err)=>{
		console.error(err)
	})


}

module.exports={init:init}

