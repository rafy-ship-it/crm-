import React, { useState } from 'react';
import { collection, addDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { TaskType, TaskPriority, TaskStatus } from '../types';
import { useAuth } from './AuthProvider';
import { Sparkles, Calendar, Type, Layout, Flag, FileText, Box } from 'lucide-react';
import { motion } from 'motion/react';
import { GoogleGenAI } from "@google/genai";

const AI_SUGGESTION_PROMPT = `You are a creative traffic manager assistance. 
Analyze the following design brief for a creative task and suggest:
1. Task Type (Post, Banner, Ad, Motion, or Carousel)
2. Priority (Low, Medium, High, or Urgent)
3. Estimated complexity (1-10)

Brief: `;

export const TaskForm: React.FC<{ onSuccess: () => void }> = ({ onSuccess }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    type: 'Post' as TaskType,
    brief: '',
    size: '1080x1080',
    deadline: '',
    priority: 'Medium' as TaskPriority,
  });

  const analyzeBrief = async () => {
    if (!formData.brief || formData.brief.length < 20) return;
    setAiLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: AI_SUGGESTION_PROMPT + formData.brief
      });
      const text = response.text || '';
      
      // Simple parsing logic (could be improved)
      if (text.includes('Post')) setFormData(prev => ({ ...prev, type: 'Post' }));
      else if (text.includes('Banner')) setFormData(prev => ({ ...prev, type: 'Banner' }));
      else if (text.includes('Carousel')) setFormData(prev => ({ ...prev, type: 'Carousel' }));
      
      if (text.includes('High')) setFormData(prev => ({ ...prev, priority: 'High' }));
      else if (text.includes('Urgent')) setFormData(prev => ({ ...prev, priority: 'Urgent' }));
    } catch (error) {
      console.error("AI Insight failed", error);
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);

    try {
      await addDoc(collection(db, 'tasks'), {
        ...formData,
        deadline: Timestamp.fromDate(new Date(formData.deadline)),
        status: 'Pending' as TaskStatus,
        submittedBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      onSuccess();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'tasks');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-10">
        <h2 className="text-3xl font-bold text-slate-900 mb-2">New Creative Request</h2>
        <p className="text-slate-500">Provide the details for your design request. Our AI can help suggest categories based on your brief.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8 bg-white p-10 rounded-3xl border border-slate-100 shadow-xl">
        <div className="space-y-2">
          <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
            <Type className="w-4 h-4 text-indigo-500" />
            Task Title
          </label>
          <input
            required
            type="text"
            placeholder="e.g. Summer Campaign Social Post"
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
            value={formData.title}
            onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
          />
        </div>

        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
              <Layout className="w-4 h-4 text-indigo-500" />
              Task Type
            </label>
            <select
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all bg-white"
              value={formData.type}
              onChange={e => setFormData(prev => ({ ...prev, type: e.target.value as TaskType }))}
            >
              <option>Post</option>
              <option>Banner</option>
              <option>Ad</option>
              <option>Motion</option>
              <option>Carousel</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
              <Flag className="w-4 h-4 text-indigo-500" />
              Priority
            </label>
            <select
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all bg-white"
              value={formData.priority}
              onChange={e => setFormData(prev => ({ ...prev, priority: e.target.value as TaskPriority }))}
            >
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
              <option>Urgent</option>
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-500" />
              Creative Brief
            </label>
            <button
              type="button"
              onClick={analyzeBrief}
              disabled={aiLoading || formData.brief.length < 20}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 bg-indigo-50 px-2 py-1 rounded-lg transition-colors disabled:opacity-50"
            >
              {aiLoading ? <div className="w-3 h-3 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div> : <Sparkles className="w-3 h-3" />}
              Get AI Insights
            </button>
          </div>
          <textarea
            required
            rows={4}
            placeholder="Describe the goals, target audience, and key messages..."
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
            value={formData.brief}
            onChange={e => setFormData(prev => ({ ...prev, brief: e.target.value }))}
          />
        </div>

        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
              <Box className="w-4 h-4 text-indigo-500" />
              Dimensions
            </label>
            <input
              type="text"
              placeholder="e.g. 1080x1080"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
              value={formData.size}
              onChange={e => setFormData(prev => ({ ...prev, size: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-500" />
              Deadline
            </label>
            <input
              required
              type="date"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
              value={formData.deadline}
              onChange={e => setFormData(prev => ({ ...prev, deadline: e.target.value }))}
            />
          </div>
        </div>

        <button
          disabled={loading}
          type="submit"
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-3 shadow-xl shadow-indigo-100 transition-all transform active:scale-95 disabled:opacity-50"
        >
          {loading ? "Submitting..." : "Submit Task Request"}
        </button>
      </form>
    </div>
  );
};
