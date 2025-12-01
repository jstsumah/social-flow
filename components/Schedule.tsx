import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { Platform } from '../types';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const Schedule: React.FC = () => {
  const { posts, updatePost } = useAppContext();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [draggedPostId, setDraggedPostId] = useState<string | null>(null);

  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const monthStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
  const monthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
  const startDate = new Date(monthStart);
  startDate.setDate(startDate.getDate() - startDate.getDay());
  const endDate = new Date(monthEnd);
  endDate.setDate(endDate.getDate() + (6 - endDate.getDay()));

  const calendarDays = [];
  let day = new Date(startDate);
  while (day <= endDate) {
    calendarDays.push(new Date(day));
    day.setDate(day.getDate() + 1);
  }

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  // Drag & Drop Handlers
  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, postId: string) => {
    setDraggedPostId(postId);
    // Visual effect
    e.currentTarget.style.opacity = '0.5';
  };

  const handleDragEnd = (e: React.DragEvent<HTMLDivElement>) => {
    e.currentTarget.style.opacity = '1';
    setDraggedPostId(null);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault(); // Necessary to allow dropping
    e.currentTarget.classList.add('bg-purple-50');
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.currentTarget.classList.remove('bg-purple-50');
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>, date: Date) => {
    e.preventDefault();
    e.currentTarget.classList.remove('bg-purple-50');
    
    if (draggedPostId) {
      const post = posts.find(p => p.id === draggedPostId);
      if (post) {
        // Update post date
        const newDate = new Date(date);
        // Preserve time if needed, currently setting to noon to avoid timezone shift issues on day boundary
        newDate.setHours(12, 0, 0, 0);
        
        updatePost({
            ...post,
            scheduledDate: newDate,
            status: 'Scheduled' // If it was draft, dragging to calendar schedules it
        });
      }
    }
    setDraggedPostId(null);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto h-[calc(100vh-80px)] flex flex-col">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Content Calendar</h2>
        <div className="flex items-center gap-4">
            <div className="flex items-center bg-white rounded-lg border border-gray-200 shadow-sm p-1">
                <button onClick={handlePrevMonth} className="p-1 hover:bg-gray-100 rounded"><ChevronLeft size={20} /></button>
                <span className="px-4 font-semibold text-sm w-32 text-center">
                    {currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </span>
                <button onClick={handleNextMonth} className="p-1 hover:bg-gray-100 rounded"><ChevronRight size={20} /></button>
            </div>
            <div className="flex gap-2">
                <button className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium shadow-sm">Month</button>
                <button className="px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium hover:bg-gray-50 text-gray-600">Week</button>
            </div>
        </div>
      </div>

      <div className="flex-1 bg-white rounded-2xl shadow-sm border border-gray-200 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="grid grid-cols-7 border-b border-gray-200 bg-gray-50">
          {days.map(d => (
            <div key={d} className="py-3 text-center text-sm font-semibold text-gray-500 uppercase tracking-wide">
              {d}
            </div>
          ))}
        </div>

        {/* Grid */}
        <div className="flex-1 grid grid-cols-7 grid-rows-5">
          {calendarDays.map((day, idx) => {
            const isToday = day.toDateString() === new Date().toDateString();
            const isCurrentMonth = day.getMonth() === currentDate.getMonth();
            const dayPosts = posts.filter(p => p.scheduledDate.toDateString() === day.toDateString());

            return (
              <div 
                key={idx} 
                className={`border-b border-r border-gray-100 p-2 min-h-[100px] relative transition-colors ${!isCurrentMonth ? 'bg-gray-50/50' : ''}`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, day)}
              >
                <div className={`text-sm font-medium mb-2 w-7 h-7 flex items-center justify-center rounded-full ${isToday ? 'bg-purple-600 text-white' : isCurrentMonth ? 'text-gray-700' : 'text-gray-400'}`}>
                  {day.getDate()}
                </div>
                
                <div className="space-y-1 overflow-y-auto max-h-[100px] custom-scrollbar">
                  {dayPosts.map(post => (
                    <div 
                        key={post.id} 
                        className="text-xs p-1.5 rounded-md bg-white border border-gray-200 shadow-sm truncate flex items-center gap-1 cursor-grab hover:border-purple-300 hover:shadow-md transition-all active:cursor-grabbing"
                        draggable
                        onDragStart={(e) => handleDragStart(e, post.id)}
                        onDragEnd={handleDragEnd}
                    >
                      <span className={`w-2 h-2 rounded-full flex-shrink-0 ${post.platform === Platform.Twitter ? 'bg-blue-400' : post.platform === Platform.Instagram ? 'bg-pink-500' : post.platform === Platform.LinkedIn ? 'bg-blue-700' : 'bg-blue-600'}`}></span>
                      <span className="truncate">{post.content}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Schedule;