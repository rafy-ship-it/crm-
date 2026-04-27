import React, { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot, updateDoc, doc, addDoc, getDocs, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Task, TaskStatus, UserProfile } from '../types';
import { useAuth } from './AuthProvider';
import { motion, AnimatePresence } from 'motion/react';
import { Clock, Filter, CheckCircle, XCircle, UserPlus, Send, ExternalLink, MessageSquare, AlertTriangle, Shield } from 'lucide-react';
import { cn } from '../lib/utils';

export const TaskList: React.FC<{ filter?: string }> = ({ filter }) => {
  const { profile, user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [designers, setDesigners] = useState<UserProfile[]>([]);
  const [selectedTask, setSelectedTask] = useState<string | null>(null);

  useEffect(() => {
    let q = query(collection(db, 'tasks'));
    
    if (filter === 'approvals') {
      q = query(q, where('status', '==', 'Pending'));
    }
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Task));
      setTasks(data.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0)));
      setLoading(false);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'tasks'));

    if (profile?.role === 'design_lead' || profile?.role === 'admin') {
      getDocs(query(collection(db, 'users'), where('role', '==', 'designer')))
        .then(snap => setDesigners(snap.docs.map(d => d.data() as UserProfile)));
    }

    return () => unsubscribe();
  }, [filter, profile?.role]);

  const updateStatus = async (taskId: string, status: TaskStatus) => {
    try {
      await updateDoc(doc(db, 'tasks', taskId), { 
        status, 
        updatedAt: serverTimestamp(),
        reviewerId: user?.uid 
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `tasks/${taskId}`);
    }
  };

  const assignTask = async (taskId: string, designerId: string) => {
    try {
      await updateDoc(doc(db, 'tasks', taskId), { 
        status: 'Assigned', 
        assignedDesignerId: designerId,
        designLeadId: user?.uid,
        updatedAt: serverTimestamp() 
      });
      // Optionally notify designer
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `tasks/${taskId}`);
    }
  };

  const [submissionUrl, setSubmissionUrl] = useState<{[key: string]: string}>({});

  const submitWork = async (taskId: string) => {
    const url = submissionUrl[taskId];
    if (!url) return;
    try {
      await updateDoc(doc(db, 'tasks', taskId), { 
        status: 'Reviewing', 
        resultUrl: url,
        updatedAt: serverTimestamp() 
      });
      setSubmissionUrl(prev => {
        const next = { ...prev };
        delete next[taskId];
        return next;
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `tasks/${taskId}`);
    }
  };

  if (loading) return <div className="p-10 text-center text-slate-500">Loading your creative flow...</div>;

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold text-slate-900 mb-2">
            {filter === 'approvals' ? 'Pending Approvals' : 'All Creative Tasks'}
          </h2>
          <p className="text-slate-500">Manage, track and approve design workflows.</p>
        </div>
        <div className="flex bg-white p-1 rounded-2xl border border-slate-200 shadow-sm">
           <div className="px-4 py-2 text-xs font-bold text-indigo-600 bg-indigo-50 rounded-xl flex items-center gap-2">
              <Shield className="w-3 h-3" /> Access: {profile?.role.replace('_', ' ')}
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {tasks.map(task => (
          <motion.div
            layout
            key={task.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden flex flex-col group hover:shadow-xl transition-all duration-300"
          >
            <div className="p-8 flex-1">
              <div className="flex justify-between items-start mb-6">
                <div className="flex items-center gap-3">
                  <span className={cn(
                    "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                    task.priority === 'Urgent' ? "bg-rose-100 text-rose-600" :
                    task.priority === 'High' ? "bg-amber-100 text-amber-600" :
                    "bg-slate-100 text-slate-600"
                  )}>
                    {task.priority}
                  </span>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{task.type}</span>
                </div>
                <div className={cn(
                  "px-4 py-1 rounded-full text-xs font-bold ring-1 ring-inset",
                  task.status === 'Done' ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20" :
                  task.status === 'Pending' ? "bg-amber-50 text-amber-700 ring-amber-600/20" :
                  task.status === 'Approved' ? "bg-indigo-50 text-indigo-700 ring-indigo-600/20" :
                  task.status === 'Revision Needed' ? "bg-rose-50 text-rose-700 ring-rose-600/20" :
                  task.status === 'Reviewing' ? "bg-blue-50 text-blue-700 ring-blue-600/20" :
                  task.status === 'Forwarded' ? "bg-purple-50 text-purple-700 ring-purple-600/20" :
                  "bg-slate-50 text-slate-700 ring-slate-600/20"
                )}>
                  {task.status}
                </div>
              </div>

              <h3 className="text-xl font-bold text-slate-900 mb-2 truncate group-hover:text-indigo-600 transition-colors uppercase">{task.title}</h3>
              <p className="text-slate-500 text-sm line-clamp-2 leading-relaxed mb-6">{task.brief}</p>

              {task.resultUrl && (
                <div className="mb-6 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Submission Link</p>
                  <a 
                    href={task.resultUrl} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-indigo-600 text-sm font-bold flex items-center gap-2 hover:underline"
                  >
                    <ExternalLink className="w-4 h-4" /> View Creative Work
                  </a>
                </div>
              )}

              <div className="flex items-center justify-between text-xs font-medium text-slate-400">
                <div className="flex items-center gap-2">
                  <Clock className="w-3 h-3" />
                  Due {new Date(task.deadline?.toDate()).toLocaleDateString()}
                </div>
                <div>ID: {task.id.slice(-5)}</div>
              </div>
            </div>

            <div className="px-8 py-6 bg-slate-50/50 border-t border-slate-100 flex flex-col gap-4">
              {/* ADMIN VIEW: Initial Approve/Reject OR Final Done */}
              {(profile?.role === 'admin' || profile?.role === 'moderator') && (
                <>
                  {task.status === 'Pending' && (
                    <div className="flex items-center gap-3 w-full">
                      <button 
                        onClick={() => updateStatus(task.id, 'Approved')}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg"
                      >
                        <CheckCircle className="w-4 h-4" /> Approve
                      </button>
                      <button 
                        onClick={() => updateStatus(task.id, 'Rejected')}
                        className="flex-1 bg-white hover:bg-rose-50 text-rose-600 py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 border border-rose-100 transition-all font-bold"
                      >
                        <XCircle className="w-4 h-4" /> Reject
                      </button>
                    </div>
                  )}
                  {task.status === 'Forwarded' && (
                    <div className="flex items-center gap-3 w-full">
                      <button 
                        onClick={() => updateStatus(task.id, 'Done')}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg"
                      >
                        <CheckCircle className="w-4 h-4" /> Mark as Done
                      </button>
                      <button 
                        onClick={() => updateStatus(task.id, 'Revision Needed')}
                        className="flex-1 bg-white text-rose-600 py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 border border-rose-100 hover:bg-rose-50 transition-all font-bold"
                      >
                        <MessageSquare className="w-4 h-4" /> Send for Correction
                      </button>
                    </div>
                  )}
                </>
              )}

              {/* DESIGN LEAD VIEW: Assign / Review */}
              {profile?.role === 'design_lead' && (
                <>
                  {task.status === 'Approved' && (
                    <div className="flex items-center gap-2">
                      <UserPlus className="w-4 h-4 text-slate-400" />
                      <select 
                        onChange={(e) => assignTask(task.id, e.target.value)}
                        className="flex-1 bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none font-bold"
                      >
                        <option value="">Assign to Designer...</option>
                        {designers.map(d => (
                          <option key={d.uid} value={d.uid}>{d.displayName}</option>
                        ))}
                      </select>
                    </div>
                  )}
                  {task.status === 'Reviewing' && (
                    <div className="flex items-center gap-3 w-full">
                      <button 
                        onClick={() => updateStatus(task.id, 'Forwarded')}
                        className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg"
                      >
                        <Send className="w-4 h-4" /> Forward to Admin
                      </button>
                      <button 
                        onClick={() => updateStatus(task.id, 'Revision Needed')}
                        className="flex-1 bg-white text-rose-600 py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 border border-rose-100 hover:bg-rose-50 transition-all font-bold"
                      >
                        <MessageSquare className="w-4 h-4" /> Correction Needed
                      </button>
                    </div>
                  )}
                </>
              )}

              {/* DESIGNER VIEW: Submit with link */}
              {profile?.role === 'designer' && (task.status === 'Assigned' || task.status === 'In Progress' || task.status === 'Revision Needed') && task.assignedDesignerId === user?.uid && (
                <div className="space-y-3">
                  <input 
                    type="url"
                    placeholder="Paste submission link (Figma/Drive)..."
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-indigo-500 font-medium"
                    value={submissionUrl[task.id] || ''}
                    onChange={(e) => setSubmissionUrl(prev => ({ ...prev, [task.id]: e.target.value }))}
                  />
                  <button 
                    disabled={!submissionUrl[task.id]}
                    onClick={() => submitWork(task.id)}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-100"
                  >
                    <Send className="w-4 h-4" /> Submit for Review
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        ))}

        {tasks.length === 0 && (
          <div className="col-span-full py-20 bg-white rounded-3xl border border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400">
            <AlertTriangle className="w-10 h-10 mb-4 opacity-20" />
            <p className="font-medium">No tasks found in this category.</p>
          </div>
        )}
      </div>
    </div>
  );
};
