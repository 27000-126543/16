import type { StatusChange } from '../types';

export const statusChanges: StatusChange[] = [
  {
    id: 'sc001',
    studentId: '2023001014',
    studentName: '黄思远',
    department: '计算机科学与技术学院',
    type: 'major_change',
    typeName: '转专业申请',
    applyDate: '2024-05-20',
    reason: '本人对软件工程方向更感兴趣，且已自学相关课程半年，希望转入软件工程专业继续学习',
    currentStep: 2,
    status: 'pending',
    steps: [
      {
        role: 'student',
        name: '黄思远',
        status: 'approved',
        date: '2024-05-20',
        comment: '已提交转专业申请及相关材料',
      },
      {
        role: 'counselor',
        name: '李辅导员',
        status: 'approved',
        date: '2024-05-22',
        comment: '该生在校表现良好，同意转出',
      },
      {
        role: 'department',
        name: '王教务',
        status: 'pending',
      },
      {
        role: 'academic',
        name: '赵主任',
        status: 'pending',
      },
    ],
  },
  {
    id: 'sc002',
    studentId: '2022001008',
    studentName: '林晓雯',
    department: '外国语学院',
    type: 'suspend',
    typeName: '休学申请',
    applyDate: '2024-05-28',
    reason: '因身体健康原因，需要住院治疗并休养，申请休学一年',
    currentStep: 3,
    status: 'pending',
    steps: [
      {
        role: 'student',
        name: '林晓雯',
        status: 'approved',
        date: '2024-05-28',
        comment: '已提交休学申请及医院证明',
      },
      {
        role: 'counselor',
        name: '张辅导员',
        status: 'approved',
        date: '2024-05-29',
        comment: '情况属实，建议批准',
      },
      {
        role: 'department',
        name: '刘教务',
        status: 'approved',
        date: '2024-05-30',
        comment: '材料齐全，同意休学',
      },
      {
        role: 'academic',
        name: '赵主任',
        status: 'pending',
      },
    ],
  },
];
