var express = require('express');
var router = express.Router();
var mongodb = require('../bin/mongodb');
var tcpServer = require('../bin/tcp-server.js');
var path = require ('path');
var moment = require('moment')


// 默认显示 
router.get('/', function(req, res, next) {

  res.sendFile('index.html',{root:path.join(__dirname , '../views')});
  // res.render('index', { title: '温湿度检测' });
});

router.get('/api/latest-data', async (req, res) => {
  const { deviceId = '3LOC87619Q9JA1A1' } = req.query; // 默认设备序列号
  try {
    const data = await mongodb.getLatestData(deviceId); // 查最新1条数据
    res.json({ code: 200, data });
  } catch (err) {
    res.json({ code: 500, msg: '获取数据失败' });
  }
});

router.get('/api/history-data', async (req, res) => {
  const { deviceId = '3LOC87619Q9JA1A1', limit = 50 } = req.query;
  try {
    const data = await mongodb.getHistoryData(deviceId, parseInt(limit)); // 按时间降序查
    res.json({ code: 200, data });
  } catch (err) {
    res.json({ code: 500, msg: '获取历史数据失败' });
  }
});

/*获取连接设备列表 */
router.get('/equipment-list', function(req, res, next) {
  const list = []
  tcpServer.equipmentArray.forEach(equipment=>{
    const data = {
      id:equipment.id,
      addr:equipment.addr
    }
    list.push(data)
  })
  res.send({code:0,data:list})
});

// 显示某设备数据
// GET /equipmentId/123456
router.get('/equipmentId/:id', function(req, res, next) {
  
  res.sendFile('index.html',{root:path.join(__dirname , '../views')});
  // res.render('index', { title: '温湿度检测-'+req.params.id });
});

// 获取某设备的历史数据
// GET /history/123456 取得设备id为12356的数据。
router.get('/history/:id', function(req, res, next) {
  mongodb.find({id:req.params.id},(err,docs)=>{
    if(err){
      res.send([])
      console.log(err)
    }
    else{
      let result = []
      docs.forEach( (doc) => {
        result.push({
          time:moment(doc.createdAt).format('mm:ss'),
          value:doc.data
        })
      });
      result.reverse()
      
      res.send(result)
    }
    
  })
});


module.exports = router;
