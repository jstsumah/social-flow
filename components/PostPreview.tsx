import React from 'react';
import { Platform } from '../types';
import { PLATFORM_CONFIG } from '../constants';
import { useAppContext } from '../context/AppContext';
import Tooltip from './Tooltip';
import { Heart, MessageCircle, Share2, MoreHorizontal, Send, Play } from 'lucide-react';

interface PostPreviewProps {
  platform: Platform;
  content: string;
  image?: string;
  video?: string;
  hashtags: string[];
}

const PostPreview: React.FC<PostPreviewProps> = ({ platform, content, image, video, hashtags }) => {
  const { connectedAccounts } = useAppContext();
  const config = PLATFORM_CONFIG[platform];
  const Icon = config.icon;
  const fullText = `${content} ${hashtags.join(' ')}`;

  // Get connected profile or fall back to defaults
  const profile = connectedAccounts[platform];
  const displayName = profile?.name || 'SocialFlow AI';
  const displayHandle = profile?.handle || config.handle;
  const displayInitials = profile?.initials || 'SF';

  // Common Header
  const Header = () => (
    <div className="flex items-center justify-between p-3 border-b border-gray-100">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-purple-400 to-blue-500 flex items-center justify-center text-white font-bold text-lg">
          {displayInitials}
        </div>
        <div className="leading-tight">
          <p className="font-bold text-sm text-gray-900">{displayName}</p>
          <p className="text-xs text-gray-500">{displayHandle}</p>
        </div>
      </div>
      <Icon className={`w-5 h-5 ${config.color}`} />
    </div>
  );

  const MediaContent = () => {
    if (video) {
        return (
            <div className="bg-black flex items-center justify-center relative w-full h-full min-h-[200px]">
                <video src={video} controls className="w-full h-auto max-h-[400px] object-contain" />
            </div>
        );
    }
    if (image) {
        return (
            <img src={image} alt="Post content" className="w-full h-auto object-cover max-h-[400px]" />
        );
    }
    return null;
  };

  if (platform === Platform.Twitter) {
    return (
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden w-full max-w-[400px] mx-auto">
        <div className="p-4 flex gap-3">
           <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-purple-400 to-blue-500 flex-shrink-0 flex items-center justify-center text-white font-bold">
               {displayInitials}
           </div>
           <div className="flex-1 min-w-0">
             <div className="flex items-center gap-2">
               <span className="font-bold text-black">{displayName}</span>
               <span className="text-gray-500 text-sm">{displayHandle} · 2m</span>
             </div>
             <p className="text-gray-900 text-[15px] whitespace-pre-wrap mt-1">{fullText}</p>
             {(image || video) && (
               <div className="mt-3 rounded-2xl overflow-hidden border border-gray-100 bg-black">
                 <MediaContent />
               </div>
             )}
             <div className="flex justify-between mt-3 text-gray-500 max-w-[80%]">
               <Tooltip content="Reply"><MessageCircle size={18} /></Tooltip>
               <Tooltip content="Retweet"><div className="flex gap-1"><Share2 size={18} className="rotate-90" /></div></Tooltip>
               <Tooltip content="Like"><Heart size={18} /></Tooltip>
               <Tooltip content="Share"><Share2 size={18} /></Tooltip>
             </div>
           </div>
        </div>
      </div>
    );
  }

  if (platform === Platform.Instagram) {
    return (
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden w-full max-w-[380px] mx-auto">
        <div className="flex items-center justify-between p-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-yellow-400 to-purple-600 p-[2px]">
              <div className="w-full h-full rounded-full bg-white p-[2px] overflow-hidden">
                 <div className="w-full h-full rounded-full bg-purple-100 flex items-center justify-center text-[10px] font-bold text-purple-600">
                     {displayInitials}
                 </div>
              </div>
            </div>
            <span className="font-semibold text-sm">{displayHandle.replace('@', '')}</span>
          </div>
          <MoreHorizontal size={20} />
        </div>
        
        <div className="aspect-square bg-gray-100 w-full overflow-hidden flex items-center justify-center relative">
            {image || video ? (
                <div className="w-full h-full flex items-center justify-center bg-black">
                    {video ? (
                        <video src={video} controls className="w-full h-full object-cover" />
                    ) : (
                        <img src={image} alt="Post content" className="w-full h-full object-cover" />
                    )}
                </div>
            ) : (
                <div className="text-gray-400 text-sm flex flex-col items-center gap-2">
                    <Icon size={40} />
                    <span>No Media Selected</span>
                </div>
            )}
            {video && <div className="absolute top-3 right-3 bg-black/50 p-1.5 rounded-full text-white"><Play size={12} fill="currentColor" /></div>}
        </div>

        <div className="p-3">
            <div className="flex justify-between mb-2">
                <div className="flex gap-4">
                    <Tooltip content="Like"><Heart size={24} /></Tooltip>
                    <Tooltip content="Comment"><MessageCircle size={24} className="-rotate-90" /></Tooltip>
                    <Tooltip content="Share"><Send size={24} /></Tooltip>
                </div>
                <div className="rotate-180"><div className="w-6 h-8 border-b-2 border-black" style={{ clipPath: 'polygon(100% 0, 0 50%, 100% 100%)'}}></div></div> {/* Mock bookmark */}
            </div>
            <p className="text-sm font-semibold mb-1">2,453 likes</p>
            <p className="text-sm">
                <span className="font-semibold mr-2">{displayHandle.replace('@', '')}</span>
                {content}
                <br/>
                <span className="text-blue-900 block mt-1">{hashtags.join(' ')}</span>
            </p>
        </div>
      </div>
    );
  }

  // LinkedIn / Facebook Generic
  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden w-full max-w-[400px] mx-auto">
      <Header />
      <div className="p-4 pb-2">
        <p className="text-sm text-gray-800 whitespace-pre-wrap">{fullText}</p>
      </div>
      {(image || video) && (
          <div className="w-full mt-2 bg-black">
             <MediaContent />
          </div>
      )}
      {!image && !video && <div className="h-4" />}
      <div className="px-4 py-2 border-t border-gray-100 flex items-center justify-between text-gray-500 text-sm">
          <Tooltip content="Like post"><div className="flex items-center gap-1"><Heart size={16} /> Like</div></Tooltip>
          <Tooltip content="Comment"><div className="flex items-center gap-1"><MessageCircle size={16} /> Comment</div></Tooltip>
          <Tooltip content="Share post"><div className="flex items-center gap-1"><Share2 size={16} /> Share</div></Tooltip>
      </div>
    </div>
  );
};

export default PostPreview;