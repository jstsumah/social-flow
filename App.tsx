import React, { useState } from 'react';
import { LayoutDashboard, PenSquare, CalendarDays, BarChart2, Settings as SettingsIcon, Zap } from 'lucide-react';
import { View } from './types';
import Dashboard from './components/Dashboard';
import CreatePost from './components/CreatePost';
import Schedule from './components/Schedule';
import Analytics from './components/Analytics';
import Settings from './components/Settings';
import Tooltip from './components/Tooltip';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>(View.Dashboard);

  const renderView = () => {
    switch (currentView) {
      case View.Dashboard:
        return <Dashboard changeView={setCurrentView} />;
      case View.Create:
        return <CreatePost />;
      case View.Schedule:
        return <Schedule />;
      case View.Analytics:
        return <Analytics />;
      case View.Settings:
        return <Settings />;
      default:
        return <Dashboard changeView={setCurrentView} />;
    }
  };

  const NavItem = ({ view, icon: Icon, label }: { view: View; icon: any; label: string }) => {
    const isActive = currentView === view;
    return (
      <Tooltip content={label} position="right">
        <button
          onClick={() => setCurrentView(view)}
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
            isActive 
              ? 'bg-purple-600 text-white shadow-lg shadow-purple-200' 
              : 'text-gray-500 hover:bg-purple-50 hover:text-purple-600'
          }`}
        >
          <Icon size={20} />
          <span className="font-medium hidden lg:block">{label}</span>
        </button>
      </Tooltip>
    );
  };

  return (
    <div className="flex h-screen bg-[#F3F4F6] text-gray-900 font-sans overflow-hidden">
      
      {/* Sidebar */}
      <aside className="w-20 lg:w-64 bg-white border-r border-gray-100 flex-col hidden md:flex z-20 shadow-sm">
        <div className="p-6 flex items-center gap-3 mb-6">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-blue-600 flex items-center justify-center text-white font-bold">
            <Zap size={18} fill="currentColor" />
          </div>
          <span className="font-bold text-xl tracking-tight hidden lg:block bg-clip-text text-transparent bg-gradient-to-r from-purple-600 to-blue-600">
            SocialFlow
          </span>
        </div>

        <nav className="flex-1 px-4 space-y-2">
          <NavItem view={View.Dashboard} icon={LayoutDashboard} label="Dashboard" />
          <NavItem view={View.Create} icon={PenSquare} label="Create Post" />
          <NavItem view={View.Schedule} icon={CalendarDays} label="Schedule" />
          <NavItem view={View.Analytics} icon={BarChart2} label="Analytics" />
        </nav>

        <div className="p-4 border-t border-gray-100">
          <Tooltip content="Settings" position="right">
            <button 
              onClick={() => setCurrentView(View.Settings)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${currentView === View.Settings ? 'bg-purple-50 text-purple-600' : 'text-gray-400 hover:bg-gray-50'}`}
            >
              <SettingsIcon size={20} />
              <span className="font-medium hidden lg:block">Settings</span>
            </button>
          </Tooltip>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Mobile Header */}
        <div className="md:hidden h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 shrink-0 z-20">
            <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-blue-600 flex items-center justify-center text-white">
                    <Zap size={16} fill="currentColor" />
                </div>
                <span className="font-bold text-lg">SocialFlow</span>
            </div>
            <button onClick={() => setCurrentView(View.Settings)} className="text-gray-500">
                <SettingsIcon size={24} />
            </button>
        </div>

        {/* Scrollable Area */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden scroll-smooth pb-24 md:pb-0">
          {renderView()}
        </div>

        {/* Mobile Navigation */}
        <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex justify-around p-3 pb-safe z-30">
             <button onClick={() => setCurrentView(View.Dashboard)} className={`p-2 rounded-full ${currentView === View.Dashboard ? 'text-purple-600 bg-purple-50' : 'text-gray-400'}`}><LayoutDashboard size={24} /></button>
             <button onClick={() => setCurrentView(View.Create)} className={`p-2 rounded-full ${currentView === View.Create ? 'text-purple-600 bg-purple-50' : 'text-gray-400'}`}><PenSquare size={24} /></button>
             <button onClick={() => setCurrentView(View.Schedule)} className={`p-2 rounded-full ${currentView === View.Schedule ? 'text-purple-600 bg-purple-50' : 'text-gray-400'}`}><CalendarDays size={24} /></button>
             <button onClick={() => setCurrentView(View.Analytics)} className={`p-2 rounded-full ${currentView === View.Analytics ? 'text-purple-600 bg-purple-50' : 'text-gray-400'}`}><BarChart2 size={24} /></button>
        </div>

      </main>

    </div>
  );
};

export default App;