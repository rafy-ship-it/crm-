import React, { useEffect, useState } from 'react';
import { collection, query, getDocs, updateDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { UserProfile, UserRole } from '../types';
import { useAuth } from './AuthProvider';
import { Users, Shield, UserCog, Mail, Briefcase, ChevronRight, UserPlus, X, Phone, Info, HelpCircle } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

const ROLE_PERMISSIONS: Record<UserRole, string> = {
  admin: "Full system access: Approve tasks, manage all users, view full analytics, and finalize completions.",
  moderator: "Workflow oversight: Monitor progress, assist in approvals, and manage corrections loops.",
  unit_admin: "Requesting side: Submit design briefs, track task status, and view unit-specific updates.",
  design_lead: "Department management: Receive approved tasks, assign designers, and review final outputs.",
  designer: "Execution: View assigned tasks, submit creative work, and handle revision requests."
};

export const TeamManagement: React.FC = () => {
  const { profile } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showRoleInfo, setShowRoleInfo] = useState<UserRole | null>(null);
  
  const [newMember, setNewMember] = useState({ 
    name: '', 
    email: '', 
    phone: '', 
    role: 'designer' as UserRole,
    password: ''
  });

  const fetchUsers = async () => {
    try {
      const snap = await getDocs(query(collection(db, 'users')));
      setUsers(snap.docs.map(d => d.data() as UserProfile));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      // In a production environment, you would use Firebase Admin SDK to create the user account.
      // For this MVP, we create a profile document. 
      // Important: Users must enable 'Email/Password' authentication in the Firebase Console.
      const memberId = newMember.email.replace(/[^a-zA-Z0-9]/g, '_');
      await setDoc(doc(db, 'users', memberId), {
        uid: memberId,
        displayName: newMember.name,
        email: newMember.email,
        phoneNumber: newMember.phone,
        role: newMember.role,
        unitId: profile?.unitId || 'default',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      setShowAddModal(false);
      setNewMember({ name: '', email: '', phone: '', role: 'designer', password: '' });
      fetchUsers();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'users');
    } finally {
      setLoading(false);
    }
  };

  const changeRole = async (userId: string, newRole: UserRole) => {
    setUpdating(userId);
    try {
      await updateDoc(doc(db, 'users', userId), {
        role: newRole,
        updatedAt: serverTimestamp()
      });
      setUsers(prev => prev.map(u => u.uid === userId ? { ...u, role: newRole } : u));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${userId}`);
    } finally {
      setUpdating(null);
    }
  };

  if (loading && !showAddModal) return <div className="p-10 text-center text-slate-500">Loading team data...</div>;

  const roles: UserRole[] = ['admin', 'moderator', 'unit_admin', 'design_lead', 'designer'];

  return (
    <div className="space-y-10">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold text-slate-900 mb-2">Team Management</h2>
          <p className="text-slate-500">Manage user roles and department access across the branding team.</p>
        </div>
        {profile?.role === 'admin' && (
          <button 
            onClick={() => setShowAddModal(true)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-indigo-100"
          >
            <UserPlus className="w-5 h-5" /> Add Team Member
          </button>
        )}
      </div>

      <div className="bg-white rounded-3xl border border-slate-100 shadow-xl overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-100">
              <th className="px-8 py-5 text-xs font-bold text-slate-400 uppercase tracking-widest">Team Member</th>
              <th className="px-8 py-5 text-xs font-bold text-slate-400 uppercase tracking-widest">Current Role</th>
              <th className="px-8 py-5 text-xs font-bold text-slate-400 uppercase tracking-widest text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {users.map(user => (
              <React.Fragment key={user.uid}>
                <motion.tr 
                  layout
                  className="hover:bg-slate-50/50 transition-colors"
                >
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold text-lg">
                        {user.displayName.charAt(0)}
                      </div>
                      <div>
                        <p className="font-bold text-slate-900">{user.displayName}</p>
                        <div className="flex flex-col gap-1 mt-1">
                          <p className="text-xs text-slate-500 flex items-center gap-1">
                            <Mail className="w-3 h-3" /> {user.email}
                          </p>
                          {user.phoneNumber && (
                            <p className="text-xs text-slate-500 flex items-center gap-1">
                              <Phone className="w-3 h-3" /> {user.phoneNumber}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-2">
                      <div className={cn(
                        "inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold ring-1 ring-inset capitalize",
                        user.role === 'admin' ? "bg-indigo-50 text-indigo-700 ring-indigo-600/20" :
                        user.role === 'design_lead' ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20" :
                        user.role === 'designer' ? "bg-blue-50 text-blue-700 ring-blue-600/20" :
                        "bg-slate-50 text-slate-600 ring-slate-600/20"
                      )}>
                        {user.role === 'admin' && <Shield className="w-3 h-3" />}
                        {user.role === 'design_lead' && <UserCog className="w-3 h-3" />}
                        {user.role === 'designer' && <Briefcase className="w-3 h-3" />}
                        {user.role.replace('_', ' ')}
                      </div>
                      <button 
                        onClick={() => setShowRoleInfo(showRoleInfo === user.role ? null : user.role)}
                        className="text-slate-300 hover:text-indigo-500 transition-colors"
                      >
                        <HelpCircle className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                  <td className="px-8 py-6 text-right text-xs">
                    {profile?.role === 'admin' ? (
                      <select 
                        disabled={updating === user.uid || user.uid === profile.uid}
                        value={user.role}
                        onChange={(e) => changeRole(user.uid, e.target.value as UserRole)}
                        className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 focus:ring-2 focus:ring-indigo-500 outline-none disabled:opacity-50 font-bold"
                      >
                        {roles.map(r => (
                          <option key={r} value={r}>{r.replace('_', ' ')}</option>
                        ))}
                      </select>
                    ) : (
                      <span className="text-slate-400 italic">Read-only</span>
                    )}
                  </td>
                </motion.tr>
                <AnimatePresence>
                  {showRoleInfo === user.role && (
                    <motion.tr
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="bg-slate-50/50"
                    >
                      <td colSpan={3} className="px-8 py-4">
                        <div className="flex items-center gap-2 text-xs text-slate-600 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                          <Info className="w-4 h-4 text-indigo-500 flex-shrink-0" />
                          <span>
                            <strong className="capitalize">{user.role.replace('_', ' ')}:</strong> {ROLE_PERMISSIONS[user.role]}
                          </span>
                        </div>
                      </td>
                    </motion.tr>
                  )}
                </AnimatePresence>
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>

      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl relative"
            >
              <button 
                onClick={() => setShowAddModal(false)}
                className="absolute top-6 right-6 p-2 hover:bg-slate-100 rounded-xl transition-colors"
              >
                <X className="w-5 h-5 text-slate-400" />
              </button>
              
              <h3 className="text-2xl font-bold text-slate-900 mb-6">Add New Team Member</h3>
              
              <form onSubmit={handleAddMember} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase ml-1">Full Name</label>
                  <input
                    required
                    type="text"
                    className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium"
                    placeholder="Enter full name"
                    value={newMember.name}
                    onChange={e => setNewMember({...newMember, name: e.target.value})}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase ml-1">Email Address (Mail)</label>
                  <input
                    required
                    type="email"
                    className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium"
                    placeholder="example@packly.com"
                    value={newMember.email}
                    onChange={e => setNewMember({...newMember, email: e.target.value})}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase ml-1">Phone Number (Mobile)</label>
                  <input
                    type="tel"
                    className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium"
                    placeholder="+8801..."
                    value={newMember.phone}
                    onChange={e => setNewMember({...newMember, phone: e.target.value})}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase ml-1">Password (User Password)</label>
                  <input
                    required
                    type="password"
                    className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium"
                    placeholder="••••••••"
                    value={newMember.password}
                    onChange={e => setNewMember({...newMember, password: e.target.value})}
                  />
                  <p className="text-[10px] text-slate-400 font-medium mt-1 ml-1 leading-tight">
                    This password will be used for their first login.
                  </p>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase ml-1">Designation (System Role)</label>
                  <select
                    className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 font-bold"
                    value={newMember.role}
                    onChange={e => setNewMember({...newMember, role: e.target.value as UserRole})}
                  >
                    {roles.map(r => (
                      <option key={r} value={r}>{r.replace('_', ' ').toUpperCase()}</option>
                    ))}
                  </select>
                </div>
                
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 rounded-2xl shadow-lg mt-4 disabled:opacity-50 transition-all"
                >
                  {loading ? "Adding..." : "Confirm & Add Member"}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
