import React from 'react';
import { View } from '../types';
import { useAppContext } from '../context/AppContext';
import { BarChart3, Calendar, TrendingUp, Users } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';

interface DashboardProps {
  changeView: (view: View) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ changeView }) => {
  const { posts, analytics } = useAppContext();

  // Calculate stats based on context data
  const scheduledCount = posts.filter(p => p.status === 'Scheduled').length;
  const totalImpressions = analytics.reduce((acc, curr) => acc + curr.impressions, 0);
  // Format large numbers
  const formatNumber = (num: number) => {
    return num >= 1000 ? `${(num / 1000).toFixed(1)}K` : num.toString();
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Welcome back! 👋</h1>
          <p className="text-gray-500 mt-2">Here's what's happening with your social accounts today.</p>
        </div>
        <button 
          onClick={() => changeView(View.Create)}
          className="bg-purple-600 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:bg-purple-700 transition-all"
        >
          + Create New Post
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Total Reach', value: '45.2K', change: '+12%', icon: Users, color: 'text-blue-500', bg: 'bg-blue-50' },
          { label: 'Engagement', value: '3.8%', change: '+0.5%', icon: TrendingUp, color: 'text-green-500', bg: 'bg-green-50' },
          { label: 'Scheduled', value: scheduledCount.toString(), change: 'Upcoming', icon: Calendar, color: 'text-purple-500', bg: 'bg-purple-50' },
          { label: 'Impressions', value: formatNumber(totalImpressions), change: '+24%', icon: BarChart3, color: 'text-orange-500', bg: 'bg-orange-50' },
        ].map((stat, i) => (
          <div key={i} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start mb-4">
              <div className={`p-3 rounded-xl ${stat.bg}`}>
                <stat.icon className={`w-6 h-6 ${stat.color}`} />
              </div>
              <span className="text-xs font-medium text-green-600 bg-green-50 px-2 py-1 rounded-full">{stat.change}</span>
            </div>
            <h3 className="text-2xl font-bold text-gray-800">{stat.value}</h3>
            <p className="text-gray-500 text-sm">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Main Chart Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h2 className="text-lg font-bold text-gray-800 mb-6">Engagement Overview</h2>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics}>
                <defs>
                  <linearGradient id="colorEngagement" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#9ca3af', fontSize: 12}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#9ca3af', fontSize: 12}} />
                <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Area type="monotone" dataKey="engagement" stroke="#8b5cf6" strokeWidth={3} fillOpacity={1} fill="url(#colorEngagement)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Schedule */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h2 className="text-lg font-bold text-gray-800 mb-6">Upcoming Posts</h2>
          <div className="space-y-4">
            {posts.filter(p => p.status === 'Scheduled').slice(0, 4).map((post) => (
              <div key={post.id} className="flex items-start gap-3 p-3 rounded-xl bg-gray-50 border border-gray-100">
                <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center shadow-sm text-lg">
                  {post.platform === 'Twitter' ? '🐦' : post.platform === 'Instagram' ? '📸' : post.platform === 'LinkedIn' ? '💼' : '📘'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{post.content}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {post.scheduledDate.toLocaleDateString()} at {post.scheduledDate.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                  </p>
                </div>
              </div>
            ))}
            {posts.filter(p => p.status === 'Scheduled').length === 0 && (
                <div className="text-center text-gray-400 py-4 text-sm">No scheduled posts</div>
            )}
            <button 
                onClick={() => changeView(View.Schedule)}
                className="w-full py-2 text-sm text-purple-600 font-medium hover:bg-purple-50 rounded-lg transition-colors"
            >
                View Full Schedule
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;