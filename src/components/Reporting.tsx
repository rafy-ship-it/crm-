import React, { useEffect, useState } from 'react';
import { collection, query, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { Task } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { Download, FileBarChart, Users, TrendingUp } from 'lucide-react';

export const Reporting: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      const snap = await getDocs(collection(db, 'tasks'));
      setTasks(snap.docs.map(d => ({ id: d.id, ...d.data() } as Task)));
      setLoading(false);
    };
    fetchAll();
  }, []);

  const typeData = [
    { name: 'Post', value: tasks.filter(t => t.type === 'Post').length },
    { name: 'Banner', value: tasks.filter(t => t.type === 'Banner').length },
    { name: 'Ad', value: tasks.filter(t => t.type === 'Ad').length },
    { name: 'Motion', value: tasks.filter(t => t.type === 'Motion').length },
    { name: 'Carousel', value: tasks.filter(t => t.type === 'Carousel').length },
  ].filter(d => d.value > 0);

  const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#f43f5e', '#8b5cf6'];

  if (loading) return <div className="p-10 text-center text-slate-500">Generating analytics...</div>;

  return (
    <div className="space-y-10">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold text-slate-900 mb-2">Performance Reports</h2>
          <p className="text-slate-500">Detailed breakdown of creative workload and unit performance.</p>
        </div>
        <button className="bg-slate-900 text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 hover:scale-105 transition-transform shadow-lg">
          <Download className="w-4 h-4" /> Export PDF
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
          <h3 className="text-xl font-bold text-slate-800 mb-8 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-indigo-500" />
            Distribution by Content Type
          </h3>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={typeData}
                  cx="50%"
                  cy="50%"
                  innerRadius={80}
                  outerRadius={120}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {typeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend verticalAlign="bottom" height={36}/>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-gradient-to-br from-indigo-600 to-violet-700 p-8 rounded-3xl text-white shadow-xl">
             <div className="flex justify-between items-start mb-6">
               <FileBarChart className="w-10 h-10 opacity-50" />
               <div className="bg-white/20 px-3 py-1 rounded-full text-xs font-bold font-mono">LIVE DATA</div>
             </div>
             <p className="text-indigo-100 font-medium mb-1">Efficiency Score</p>
             <h4 className="text-5xl font-bold mb-4">94.2%</h4>
             <p className="text-sm text-indigo-100 leading-relaxed">
               Average turnaround time remains under 3 days across all units this month.
             </p>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-6">
            <div className="p-4 bg-emerald-50 rounded-2xl">
              <Users className="w-8 h-8 text-emerald-600" />
            </div>
            <div>
              <p className="text-slate-500 font-medium">Active Collaborators</p>
              <h4 className="text-2xl font-bold text-slate-900">12 Designers</h4>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
