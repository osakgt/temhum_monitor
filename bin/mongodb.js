const MongoClient = require('mongodb').MongoClient;


const url = 'mongodb://localhost:27017';
const collectionName = 'equipment-data'; // 存储温湿度的集合名
const dbName = 'demo2';
const MAX_DATA_COUNT = 20;  //保存的最大数据

let mongodb ={
  dbClient:null,
  db:null,
  insert:null,
  find:null
}

async function getCollection() {
  const dbClient = await MongoClient.connect(url);
  const db = dbClient.db(dbName);
  const collection = db.collection(collectionName);

  await collection.createIndex({ timestamp: -1 }); 
  console.log("开启降序索引");

  return collection;
}

// const dbClient = new MongoClient(url);
// mongodb.dbClient = dbClient
// console.log('尝试连接数据库...')
// dbClient.connect().then(()=>{
//   mongodb.db = dbClient.db(dbName);
//   const collection = mongodb.db.collection('equipment-data');     //创建一个集合
//   //创建TTL（time to live） 索引，只保留一个小时内的数据，超出就自动删除。
//   collection.createIndex( { "createdAt": 1 }, { expireAfterSeconds: 3600 } )    //1表示升序索引

//   console.log('成功连接mongodb数据库。');
// }).catch(()=>{
//   console.error('连接数据库失败。')
// })

async function insertSensorData(temperature, humidity, deviceId) {
  try {
    const collection = await getCollection();
    const data = {
      deviceId,
      temperature: parseFloat(temperature),
      humidity: parseFloat(humidity),
      timestamp: new Date()
    };
    await collection.insertOne(data);
    console.log('MongoDB存储成功;', data);
    return true;
  } catch (err) {
    console.error('MongoDB存储失败;', err);
    return false;
  }
}
  // 查询历史数据（用于图表）
  async function getLatestData(deviceId) {
    const collection = await getCollection();
    return collection.findOne(
      { deviceId },
      { sort: { timestamp: -1 } } // 按时间降序，取最新1条
    );
  }

  async function getHistoryData(deviceId, limit) {
    const collection = await getCollection();
    return collection.find(
      { deviceId },
      { sort: { timestamp: -1 }, limit } // 最新的N条数据
    ).toArray();
  }


module.exports={
  mongodb:mongodb,
  insertSensorData:insertSensorData,
  getCollection:getCollection,
  getLatestData:getLatestData,
  getHistoryData:getHistoryData
  
};