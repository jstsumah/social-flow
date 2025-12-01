import { Platform, Post, AnalyticMetric } from './types';
import { Twitter, Instagram, Linkedin, Facebook } from 'lucide-react';

export const PLATFORM_CONFIG = {
  [Platform.Twitter]: {
    icon: Twitter,
    color: 'text-blue-400',
    bgColor: 'bg-blue-50',
    limit: 280,
    handle: '@socialflow_ai'
  },
  [Platform.Instagram]: {
    icon: Instagram,
    color: 'text-pink-600',
    bgColor: 'bg-pink-50',
    limit: 2200,
    handle: 'socialflow.ai'
  },
  [Platform.LinkedIn]: {
    icon: Linkedin,
    color: 'text-blue-700',
    bgColor: 'bg-blue-50',
    limit: 3000,
    handle: 'SocialFlow AI'
  },
  [Platform.Facebook]: {
    icon: Facebook,
    color: 'text-blue-600',
    bgColor: 'bg-blue-50',
    limit: 63206,
    handle: 'SocialFlow AI'
  }
};

export const MOCK_POSTS: Post[] = [
  {
    id: '1',
    content: "Just launched our new AI features! 🚀 #Tech #AI",
    platform: Platform.Twitter,
    scheduledDate: new Date(Date.now() + 86400000), // Tomorrow
    status: 'Scheduled'
  },
  {
    id: '2',
    content: "Behind the scenes at the office today. The team is working hard on the new update.",
    image: "https://picsum.photos/800/800",
    platform: Platform.Instagram,
    scheduledDate: new Date(Date.now() - 86400000), // Yesterday
    status: 'Published'
  },
  {
    id: '3',
    content: "We are hiring! Looking for Senior React Engineers to join our dynamic team.",
    platform: Platform.LinkedIn,
    scheduledDate: new Date(Date.now() + 172800000), // 2 days
    status: 'Draft'
  }
];

export const MOCK_ANALYTICS: AnalyticMetric[] = [
  { date: 'Mon', engagement: 240, impressions: 1200, clicks: 45 },
  { date: 'Tue', engagement: 300, impressions: 1500, clicks: 60 },
  { date: 'Wed', engagement: 200, impressions: 1000, clicks: 30 },
  { date: 'Thu', engagement: 450, impressions: 2200, clicks: 90 },
  { date: 'Fri', engagement: 500, impressions: 2500, clicks: 110 },
  { date: 'Sat', engagement: 350, impressions: 1800, clicks: 70 },
  { date: 'Sun', engagement: 400, impressions: 2000, clicks: 85 },
];