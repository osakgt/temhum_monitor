// 导入net模块:
const net = require('net')
const PORT = "9003"
const equipmentArray = []
const TIMEOUT = 60*1000; // 30秒没接收到数据就断开连接
const mongodb = require('./mongodb.js')
const websocket = require('./websocket.js')
const tcpClient = require('./tcp-client.js')
const clientStates = new Map();
const HOST = "0.0.0.0"

//创建服务器对象
const server = net.createServer((socket)=>{
  //connect
  const socketKey = `${socket.remoteAddress}:${socket.remotePort}`;
  // 初始化状态：未认证，设备ID为空
  clientStates.set(socketKey, { hasAuth: false, deviceId: '' });
  console.log('\n设备客户端已连接,等待序列号认证');
  let buffer = ''

  // receive data
  socket.on("data",data=>{
	// 将接收到的数据作为最新的数据
	buffer += data.toString();
	console.log('收到原始数据：', buffer.trim());

	const state = clientStates.get(socketKey);
    if (!state.hasAuth) {
      // 透传模式，序列号
      const deviceId = buffer.trim();
      if (deviceId) { 
        handleDeviceAuth(deviceId, socket, socketKey);
        buffer = ''; // 清空缓存，
      }
    } else {
      // 阶段2：处理温湿度数据（按#格式分割）
      const dataArr = buffer.split('#').filter(item => item.trim() !== '');
      buffer = buffer.endsWith('#') ? '' : buffer.split('#').pop() || '';

      dataArr.forEach((item) => {
        const cleanItem = item.trim().replace(/\r\n/g, '');
        handleSensorData(cleanItem, socket, socketKey);
      });
   	 }

  })

  // close
  socket.on('close',()=>{
		console.log(socket.id,"close")
		// console.log("equipmentArray.length:",equipmentArray.length)
		deleteEquipment(socket.id,socket.addr)
	})
	
	socket.on('error',()=>{
		console.log(addr,socket.id,"error")
		deleteEquipment(socket.id,socket.addr)
	})

	// socket.setTimeout(TIMEOUT);
	// // 超过一定时间 没接收到数据，就主动断开连接。
	// socket.on('timeout', () => {
	// 	console.log(socket.id,socket.addr,'socket timeout');
	// 	deleteEquipment(socket.id,socket.addr)
	// 	socket.end();
	// });

})

server.on("error",(err)=>{
	console.log(err)
})

//开启监听
server.listen({port: PORT,host: HOST}, () => {
	console.log('TCP服务器 启动：', server.address())
	
	// setTimeout(() => {
	// 	tcpClient.init()
	// }, 3000);
})

function handleDeviceAuth(deviceId, socket, socketKey) {
	const validDeviceId = '3LOC87619Q9JA1A1'; //序列号
	const state = clientStates.get(socketKey);
	if (deviceId) {
	  state.hasAuth = true;
	  state.deviceId = deviceId;
	  socket.write('序列号认证成功，可开始发送温湿度数据');
	  console.log(`设备 ${deviceId} 认证成功`);
	} else {
	  socket.write('请先发送序列号\n');
	}
  }

//处理从mcu读取的数据
  function handleSensorData(dataStr, socket, socketKey) {
	const state = clientStates.get(socketKey);
	const [temperature, humidity] = dataStr.split(',');
  
	// 格式校验
	const tempRegex = /^\d+\.\d{2}$/;
	if (!temperature || !humidity || !tempRegex.test(temperature) || !tempRegex.test(humidity)) {
	  const errorMsg = `格式错误！当前接收：${dataStr}\n`;
	  console.error(errorMsg);
	  socket.write(errorMsg);
	  return;
	}
  
	// 调用MongoDB存储，传入deviceId
	mongodb.insertSensorData(temperature, humidity, state.deviceId)
	  .then((success) => {
		if (success) {
		  socket.write(`服务器已接收：温度${temperature}℃，湿度${humidity}%RH\n`);
		} else {
		  socket.write('数据存储失败，请重试\n');
		}
	  });
  }
  // 给列表添加设备
function addEquipment(socket) {
	// 先从列表删除旧的同名连接
	deleteEquipment(socket.id,socket.addr)
	equipmentArray.push(socket)
	
}

// 从列表中删除设备
function deleteEquipment(id,addr){
	if(!id || !addr){
		return ;
	}

	let index = null
	let i
	// 从数组中找到它的位置
	for(i=0;i<equipmentArray.length;i++){
		if(equipmentArray[i].id === id && equipmentArray[i].addr === addr){
			index = i;
		}
	}
	// 从数组中删除该设备
	if(index != null){
		equipmentArray.splice(index,1)
	}
	
}

// 在列表中找到某个id、addr的设备，结果为数组，可能包含多个socket。
function findEquipment(id,addr) {
	let result = []
	let i

	for(i=0;i<equipmentArray.length;i++){
		if(equipmentArray[i].id === id && equipmentArray[i].addr === addr){
			result.push(equipmentArray[i])
		}
	}
	return result
}

// 在列表中找到某个id的设备，结果为数组，可能包含多个socket。
function findEquipmentById(id) {
	let result = []
	let i

	for(i=0;i<equipmentArray.length;i++){
		if(equipmentArray[i].id === id){
			result.push(equipmentArray[i])
		}
	}
	return result
}

// 给设备发送控制命令
function sentCommand(id,command) {
	let equipments = findEquipmentById(id)
	if(equipments.length === 0){
		return;
	}
	if(command === 'open'){
		equipments.forEach((socket)=>{
			socket.write("1", 'ascii')
		})
	}
	else if(command === 'close'){
		equipments.forEach((socket)=>{
			socket.write("0", 'ascii')
		})
	}

}

module.exports={
	equipmentArray:equipmentArray,
	addEquipment:addEquipment,
	deleteEquipment:deleteEquipment,
	findEquipment:findEquipment,
	sentCommand:sentCommand
}