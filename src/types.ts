export type UserRole = 'admin' | 'moderator' | 'unit_admin' | 'design_lead' | 'designer';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  unit?: string;
  phoneNumber?: string;
  createdAt: any;
  updatedAt?: any;
}

export type TaskType = 'Post' | 'Banner' | 'Ad' | 'Motion' | 'Carousel';
export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';
export type TaskStatus = 'Pending' | 'Approved' | 'Rejected' | 'Assigned' | 'In Progress' | 'Reviewing' | 'Revision Needed' | 'Forwarded' | 'Done';

export interface Task {
  id: string;
  title: string;
  type: TaskType;
  brief: string;
  size: string;
  deadline: any;
  priority: TaskPriority;
  status: TaskStatus;
  unitId: string;
  submittedBy: string;
  assignedDesignerId?: string;
  reviewerId?: string;
  designLeadId?: string;
  resultUrl?: string;
  createdAt: any;
  updatedAt: any;
}

export interface Assignment {
  id: string;
  taskId: string;
  designerId: string;
  assignedBy: string;
  status: 'Assigned' | 'In Progress' | 'Correction Needed' | 'Pending Review' | 'Done';
  feedback?: string;
  resultUrl?: string;
  createdAt: any;
  updatedAt: any;
}

export interface Notification {
  id: string;
  userId: string;
  message: string;
  type: string;
  read: boolean;
  createdAt: any;
}
