import React, { useEffect, useState } from 'react';
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from '../firebase';
import { Task, TaskStatus } from '../types';
import { useAuth } from './AuthProvider';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Clock, CheckCircle2, AlertCircle, PlayCircle, Layers, FileText } from 'lucide-react';

const StatCard: React.FC<{ label: string; value: number; icon: React.ReactNode; color: string }> = ({ label, value, icon, color }) => (
  <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
    <div className="flex items-center justify-between mb-4">
      <div className={`p-3 rounded-2xl ${color}`}>
        {icon}
      </div>
      <span className="text-3xl font-bold text-slate-800">{value}</span>
    </div>
    <p className="text-slate-500 font-medium">{label}</p>
  </div>
);

export const Dashboard: React.FC = () => {
  const { profile } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTasks = async () => {
      try {
        const q = query(collection(db, 'tasks'), orderBy('createdAt', 'desc'), limit(50));
        const snapshot = await getDocs(q);
        setTasks(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Task)));
      } catch (error) {
        console.error("Error fetching dashboard data", error);
      } finally {
        setLoading(false);
      }
    };
    fetchTasks();
  }, []);

  const stats = {
    pending: tasks.filter(t => t.status === 'Pending').length,
    inProgress: tasks.filter(t => t.status === 'In Progress' || t.status === 'Assigned').length,
    completed: tasks.filter(t => t.status === 'Completed').length,
    revisions: tasks.filter(t => t.status === 'Revision Needed').length,
  };

  const chartData = [
    { name: 'Pending', value: stats.pending, color: '#f59e0b' },
    { name: 'Active', value: stats.inProgress, color: '#6366f1' },
    { name: 'Revision', value: stats.revisions, color: '#f43f5e' },
    { name: 'Done', value: stats.completed, color: '#10b981' },
  ];

  if (loading) return <div className="p-10 text-center text-slate-500">Loading metrics...</div>;

  return (
    <div className="space-y-10">
      <div>
        <h2 className="text-3xl font-bold text-slate-900 mb-2">Welcome back, {profile?.displayName?.split(' ')[0]}</h2>
        <p className="text-slate-500">Here's what's happening with the creative team today.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard label="Pending Approval" value={stats.pending} icon={<Clock className="text-amber-600" />} color="bg-amber-50" />
        <StatCard label="In Progress" value={stats.inProgress} icon={<PlayCircle className="text-indigo-600" />} color="bg-indigo-50" />
        <StatCard label="Completed" value={stats.completed} icon={<CheckCircle2 className="text-emerald-600" />} color="bg-emerald-50" />
        <StatCard label="Under Revision" value={stats.revisions} icon={<AlertCircle className="text-rose-600" />} color="bg-rose-50" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
          <h3 className="text-xl font-bold text-slate-800 mb-8 flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-500" />
            Task Volume by Status
          </h3>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b' }} />
                <Tooltip 
                  cursor={{ fill: '#f8fafc' }}
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="value" radius={[8, 8, 0, 0]} barSize={50}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm flex flex-col">
          <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-500" />
            Recent Activity
          </h3>
          <div className="flex-1 space-y-6">
            {tasks.slice(0, 5).map(task => (
              <div key={task.id} className="flex items-start gap-4">
                <div className="w-2 h-2 mt-2 rounded-full bg-indigo-500 flex-shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-slate-800 leading-tight">{task.title}</p>
                  <p className="text-xs text-slate-500 mt-1">{task.status} • {new Date(task.createdAt?.toDate()).toLocaleDateString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
