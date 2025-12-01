export enum Platform {
  Twitter = 'Twitter',
  Instagram = 'Instagram',
  LinkedIn = 'LinkedIn',
  Facebook = 'Facebook'
}

export enum View {
  Dashboard = 'Dashboard',
  Create = 'Create',
  Schedule = 'Schedule',
  Analytics = 'Analytics',
  Settings = 'Settings'
}

export interface UserProfile {
  name: string;
  handle: string;
  avatar?: string;
  initials: string;
}

export interface Post {
  id: string;
  content: string;
  image?: string;
  video?: string;
  platform: Platform;
  scheduledDate: Date;
  status: 'Draft' | 'Scheduled' | 'Published';
  liveUrl?: string; // The URL of the published post on the social platform
}

export interface Template {
  id: string;
  name: string;
  content: string;
  hashtags: string[];
  image?: string;
  video?: string;
  platform: Platform;
}

export interface AnalyticMetric {
  date: string;
  engagement: number;
  impressions: number;
  clicks: number;
}

export interface GeneratedContent {
  text: string;
  hashtags: string[];
}