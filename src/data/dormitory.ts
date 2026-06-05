import type { Dormitory } from '../types';

export const dormitory: Dormitory = {
  id: 'd001',
  building: '学生公寓3号楼',
  roomNumber: '302',
  floor: 3,
  capacity: 4,
  currentResidents: 3,
  facilities: ['空调', '独立卫浴', '书桌', '衣柜', '网络端口'],
  overallMatchScore: 87,
  roommates: [
    {
      id: 'u001',
      name: '张小明',
      studentId: '2023001001',
      major: '计算机科学与技术',
      grade: '大二',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=zhangxiaoming',
      habits: ['早起', '看书', '编程', '打篮球'],
      matchScore: 100,
    },
    {
      id: 'r001',
      name: '刘子轩',
      studentId: '2023001005',
      major: '软件工程',
      grade: '大二',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=liuzixuan',
      habits: ['早睡早起', '编程', '打游戏', '听音乐'],
      matchScore: 85,
    },
    {
      id: 'r002',
      name: '赵雨桐',
      studentId: '2023001006',
      major: '数据科学与大数据',
      grade: '大二',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=zhaoyutong',
      habits: ['晚睡', '看电影', '打羽毛球', '摄影'],
      matchScore: 76,
    },
  ],
};
