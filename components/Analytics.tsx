import React from 'react';
import { MOCK_ANALYTICS } from '../constants';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';

const Analytics: React.FC = () => {
  return (
    <div className="p-6 max-w-7xl mx-auto">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Performance Analytics</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <h3 className="text-lg font-bold text-gray-800 mb-4">Impressions vs Engagement</h3>
            <div className="h-[350px]">
                <ResponsiveContainer width="100%" height="100%">
                <BarChart data={MOCK_ANALYTICS}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                    <XAxis dataKey="date" axisLine={false} tickLine={false} />
                    <YAxis axisLine={false} tickLine={false} />
                    <Tooltip 
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                        cursor={{fill: '#f9fafb'}}
                    />
                    <Legend />
                    <Bar dataKey="impressions" fill="#c4b5fd" radius={[4, 4, 0, 0]} name="Impressions" />
                    <Bar dataKey="engagement" fill="#7c3aed" radius={[4, 4, 0, 0]} name="Engagement" />
                </BarChart>
                </ResponsiveContainer>
            </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <h3 className="text-lg font-bold text-gray-800 mb-4">Link Clicks</h3>
             <div className="h-[350px]">
                <ResponsiveContainer width="100%" height="100%">
                <BarChart data={MOCK_ANALYTICS}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                    <XAxis dataKey="date" axisLine={false} tickLine={false} />
                    <YAxis axisLine={false} tickLine={false} />
                    <Tooltip 
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                        cursor={{fill: '#f9fafb'}}
                    />
                    <Bar dataKey="clicks" fill="#f472b6" radius={[4, 4, 0, 0]} name="Clicks" />
                </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;