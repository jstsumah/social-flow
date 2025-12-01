import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Platform, View, Post, Template } from '../types';
import { PLATFORM_CONFIG } from '../constants';
import { generatePostContent, generatePostImage, optimizeText, generatePostVideo } from '../services/geminiService';
import { searchStockImages, StockImage } from '../services/stockService';
import { shortenUrl, findUrls } from '../services/linkService';
import { publishPostToPlatform } from '../services/platformService';
import { useAppContext } from '../context/AppContext';
import PostPreview from './PostPreview';
import Tooltip from './Tooltip';
import { Wand2, Image as ImageIcon, Sparkles, Send, Copy, RefreshCw, Loader2, Calendar, AlertTriangle, X, Clock, Crop, Check, ZoomIn, RectangleHorizontal, RectangleVertical, Square, LayoutTemplate, ChevronDown, Plus, Trash2, FileText, Save, Video, CheckCircle2, MessageSquare, Layers, Search, Download, ExternalLink, Link2, Type as TypeIcon, Smile, Move, Palette, Upload, Globe } from 'lucide-react';

// Define local interface for casting to avoid global conflict
interface AIStudio {
  hasSelectedApiKey: () => Promise<boolean>;
  openSelectKey: () => Promise<void>;
}

interface EditorLayer {
  id: string;
  type: 'text' | 'image' | 'emoji';
  content: string; // text content or image data url
  x: number;
  y: number;
  width?: number; // for images
  height?: number; // for images
  fontSize?: number; // for text/emoji
  color?: string; // for text
  fontFamily?: string;
}

const TONES = ['Professional', 'Witty', 'Urgent', 'Empathetic', 'Casual', 'Luxury', 'Controversial'];
const FRAMEWORKS = ['Standard', 'Promotional', 'Educational', 'AIDA', 'PAS', 'Question', 'Storytelling'];
const EMOJIS = ['🔥', '❤️', '🚀', '✨', '💡', '🎉', '👋', '💰', '📈', '⭐', '🎁', '💬'];
const COLORS = ['#FFFFFF', '#000000', '#F43F5E', '#8B5CF6', '#3B82F6', '#10B981', '#F59E0B'];

// Helper to convert text to mathematical bold unicode
const toBold = (text: string) => {
  const chars: Record<string, string> = {
    A: '𝐀', B: '𝐁', C: '𝐂', D: '𝐃', E: '𝐄', F: '𝐅', G: '𝐆', H: '𝐇', I: '𝐈', J: '𝐉', K: '𝐊', L: '𝐋', M: '𝐌', N: '𝐍', O: '𝐎', P: '𝐏', Q: '𝐐', R: '𝐑', S: '𝐒', T: '𝐓', U: '𝐔', V: '𝐕', W: '𝐖', X: '𝐗', Y: '𝐘', Z: '𝐙',
    a: '𝐚', b: '𝐛', c: '𝐜', d: '𝐝', e: '𝐞', f: '𝐟', g: '𝐠', h: '𝐡', i: '𝐢', j: '𝐣', k: '𝐤', l: '𝐥', m: '𝐦', n: '𝐧', o: '𝐨', p: '𝐩', q: '𝐪', r: '𝐫', s: '𝐬', t: '𝐭', u: '𝐮', v: '𝐯', w: '𝐰', x: '𝐱', y: '𝐲', z: '𝐳',
    0: '𝟎', 1: '𝟏', 2: '𝟐', 3: '𝟑', 4: '𝟒', 5: '𝟓', 6: '𝟔', 7: '𝟕', 8: '𝟖', 9: '𝟗'
  };
  return text.split('').map(char => chars[char] || char).join('');
};

const CreatePost: React.FC = () => {
  const { connectedAccounts, addPost, updatePost, deletePost, posts, isSyncing: isAppSyncing } = useAppContext();
  
  // Multi-platform state
  const [selectedPlatforms, setSelectedPlatforms] = useState<Platform[]>([Platform.Twitter]);
  const [previewPlatform, setPreviewPlatform] = useState<Platform>(Platform.Twitter);
  
  // Generator State
  const [topic, setTopic] = useState('');
  const [tone, setTone] = useState('Professional');
  const [framework, setFramework] = useState('Standard');

  const [content, setContent] = useState('');
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [generatedImage, setGeneratedImage] = useState<string | undefined>(undefined);
  const [generatedVideo, setGeneratedVideo] = useState<string | undefined>(undefined);
  const [isGeneratingText, setIsGeneratingText] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [isShortening, setIsShortening] = useState(false);
  const [isPosting, setIsPosting] = useState(false);
  const [isDownloadingImage, setIsDownloadingImage] = useState(false);
  
  // Publishing Progress State
  const [showPublishOverlay, setShowPublishOverlay] = useState(false);
  const [publishStatus, setPublishStatus] = useState<Record<string, { status: 'pending' | 'success' | 'error', url?: string, msg?: string }>>({});

  // State to track if we are editing an existing post/draft
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [originalDraftPlatform, setOriginalDraftPlatform] = useState<Platform | null>(null);
  
  // Scheduling State
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduleDate, setScheduleDate] = useState('');

  // Image Editor State
  const [editingImage, setEditingImage] = useState<string | null>(null);
  const [editorConfig, setEditorConfig] = useState({ zoom: 1, x: 0, y: 0, aspect: 1 });
  const [editorLayers, setEditorLayers] = useState<EditorLayer[]>([]);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [editorTab, setEditorTab] = useState<'adjust' | 'text' | 'stickers'>('adjust');
  
  // Interaction State for Editor
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [elementDragOffset, setElementDragOffset] = useState({ x: 0, y: 0 });
  
  const editorImageRef = useRef<HTMLImageElement>(null);
  const editorContainerRef = useRef<HTMLDivElement>(null);

  // Template State
  const [templates, setTemplates] = useState<Template[]>([]);
  const [showTemplateMenu, setShowTemplateMenu] = useState(false);
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState('');

  // Drafts Menu State
  const [showDraftsMenu, setShowDraftsMenu] = useState(false);

  // Stock Media State
  const [showStockModal, setShowStockModal] = useState(false);
  const [stockQuery, setStockQuery] = useState('');
  const [stockImages, setStockImages] = useState<StockImage[]>([]);
  const [isSearchingStock, setIsSearchingStock] = useState(false);

  const drafts = posts.filter(p => p.status === 'Draft');

  // Load Templates on mount
  useEffect(() => {
    const saved = localStorage.getItem('socialflow_templates');
    if (saved) {
      try {
        setTemplates(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to parse templates');
      }
    }
  }, []);

  // Ensure preview platform is always one of the selected platforms
  useEffect(() => {
    if (!selectedPlatforms.includes(previewPlatform)) {
      if (selectedPlatforms.length > 0) {
        setPreviewPlatform(selectedPlatforms[0]);
      }
    }
  }, [selectedPlatforms, previewPlatform]);

  const togglePlatform = (p: Platform) => {
    setSelectedPlatforms(prev => {
        if (prev.includes(p)) {
            // Prevent deselecting the last platform
            if (prev.length === 1) return prev;
            return prev.filter(item => item !== p);
        } else {
            return [...prev, p];
        }
    });
  };

  // Format content logic (memoized for preview)
  const formatContentForPlatform = (text: string, plat: Platform): string => {
    if (plat === Platform.LinkedIn) {
        const lines = text.split('\n');
        // Bold the first line (headline/hook)
        if (lines.length > 0 && lines[0].trim().length > 0) {
            lines[0] = toBold(lines[0]);
        }
        return lines.join('\n');
    }
    return text;
  };

  const previewContent = useMemo(() => formatContentForPlatform(content, previewPlatform), [content, previewPlatform]);
  const currentPlatformConfig = PLATFORM_CONFIG[previewPlatform];

  const handleGenerateText = async () => {
    if (!topic) return;
    setIsGeneratingText(true);
    try {
      // Use previewPlatform as the context for generation
      const result = await generatePostContent(topic, previewPlatform, tone, framework);
      setContent(result.content);
      setHashtags(result.hashtags || []);
    } catch (e) {
      alert("Failed to generate text. Check API Key.");
    } finally {
      setIsGeneratingText(false);
    }
  };

  const handleGenerateImage = async () => {
    if (!topic && !content) return;
    setIsGeneratingImage(true);
    try {
      const prompt = `A high quality, social media aesthetic image about: ${topic || content}. 4k, trending on artstation.`;
      const base64Image = await generatePostImage(prompt);
      setGeneratedImage(base64Image);
      setGeneratedVideo(undefined); // Clear video if image generated
    } catch (e) {
      alert("Failed to generate image. Check API Key.");
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const handleGenerateVideo = async () => {
    if (!topic && !content) return;
    
    // Check for Paid Key
    const aiStudio = (window as any).aistudio as AIStudio | undefined;
    if (aiStudio && aiStudio.hasSelectedApiKey) {
      const hasKey = await aiStudio.hasSelectedApiKey();
      if (!hasKey) {
        if (window.confirm("Video generation requires a paid API key. Would you like to select one now?")) {
            await aiStudio.openSelectKey();
        } else {
            return;
        }
      }
    }

    setIsGeneratingVideo(true);
    try {
      const prompt = topic || content;
      const base64Video = await generatePostVideo(prompt);
      setGeneratedVideo(base64Video);
      setGeneratedImage(undefined); // Clear image if video generated
    } catch (e: any) {
        if (e.message && e.message.includes("Requested entity was not found")) {
             if (window.confirm("Your API key session may have expired. Select key again?")) {
                 const aiStudio = (window as any).aistudio as AIStudio | undefined;
                 if (aiStudio && aiStudio.openSelectKey) {
                     await aiStudio.openSelectKey();
                 }
             }
        } else {
             alert("Failed to generate video. Please try again.");
        }
    } finally {
      setIsGeneratingVideo(false);
    }
  };

  const handleOptimize = async () => {
    if (!content) return;
    setIsOptimizing(true);
    try {
      const optimized = await optimizeText(content);
      setContent(optimized);
    } catch (e) {
      alert("Failed to optimize.");
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleShortenLinks = async () => {
      if (!content) return;
      setIsShortening(true);
      try {
          const urls = findUrls(content);
          if (urls.length === 0) {
              alert("No URLs found to shorten.");
              return;
          }
          let newContent = content;
          for (const url of urls) {
              // Skip if already shortened to avoid double processing in a real app
              if (url.includes('sflow.ly')) continue;
              const short = await shortenUrl(url);
              newContent = newContent.replace(url, short);
          }
          setContent(newContent);
      } catch(e) {
          console.error(e);
          alert("Failed to shorten links");
      } finally {
          setIsShortening(false);
      }
  };

  // --- Stock Media Handlers ---
  const handleOpenStockModal = () => {
      setStockQuery(topic || 'Business'); // Default to topic if available
      handleSearchStock(topic || 'Business');
      setShowStockModal(true);
  };

  const handleSearchStock = async (query: string) => {
      if (!query.trim()) return;
      setIsSearchingStock(true);
      try {
          const results = await searchStockImages(query);
          setStockImages(results);
      } catch (e) {
          console.error(e);
      } finally {
          setIsSearchingStock(false);
      }
  };

  const handleSelectStockImage = async (url: string) => {
      setIsDownloadingImage(true);
      try {
        // Fetch and convert to base64 to avoid CORS/Tainted Canvas issues in the editor
        const response = await fetch(url);
        const blob = await response.blob();
        const reader = new FileReader();
        reader.onloadend = () => {
            const base64data = reader.result as string;
            setGeneratedImage(base64data);
            setGeneratedVideo(undefined);
            setShowStockModal(false);
            setIsDownloadingImage(false);
        };
        reader.readAsDataURL(blob);
      } catch (e) {
          console.error("Failed to download stock image", e);
          // Fallback to URL (might cause editor issues, but better than nothing)
          setGeneratedImage(url);
          setGeneratedVideo(undefined);
          setShowStockModal(false);
          setIsDownloadingImage(false);
      }
  };

  // --- Image Editor Handlers ---

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setEditingImage(reader.result as string);
        setEditorConfig({ zoom: 1, x: 0, y: 0, aspect: 1 });
        setEditorLayers([]); // Reset layers for new image
        setSelectedLayerId(null);
      };
      reader.readAsDataURL(file);
    }
    // Reset input
    e.target.value = '';
  };

  // Start Editing Logic
  const openEditor = (imgSrc: string) => {
      setEditingImage(imgSrc);
      setEditorConfig({ zoom: 1, x: 0, y: 0, aspect: 1 });
      setEditorLayers([]);
      setSelectedLayerId(null);
  };

  // Editor Interaction
  const handleEditorMouseDown = (e: React.MouseEvent) => {
    // If we clicked a layer, select it. If we clicked background, drag background.
    // Event delegation is handled by the layer elements stopping propagation.
    // If this fires, it means we clicked the background.
    e.preventDefault();
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
    
    // Store initial positions
    if (selectedLayerId) {
        // Deselect if clicking background
        setSelectedLayerId(null);
    }
  };

  const handleLayerMouseDown = (e: React.MouseEvent, id: string) => {
      e.stopPropagation();
      e.preventDefault();
      setSelectedLayerId(id);
      setIsDragging(true);
      setDragStart({ x: e.clientX, y: e.clientY });
      
      const layer = editorLayers.find(l => l.id === id);
      if (layer) {
          setElementDragOffset({ x: layer.x, y: layer.y });
      }
  };

  const handleEditorMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;

    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;

    if (selectedLayerId) {
        // Moving a layer
        setEditorLayers(prev => prev.map(l => {
            if (l.id === selectedLayerId) {
                return {
                    ...l,
                    x: elementDragOffset.x + dx,
                    y: elementDragOffset.y + dy
                };
            }
            return l;
        }));
    } else {
        // Moving background
        setEditorConfig(prev => ({
            ...prev,
            x: prev.x + dx,
            y: prev.y + dy
        }));
        setDragStart({ x: e.clientX, y: e.clientY });
    }
  };

  const handleEditorMouseUp = () => {
    setIsDragging(false);
  };

  const addTextLayer = () => {
      const newLayer: EditorLayer = {
          id: Date.now().toString(),
          type: 'text',
          content: 'Double Tap to Edit',
          x: 200, // center-ish
          y: 200,
          fontSize: 24,
          color: '#ffffff',
          fontFamily: 'Inter, sans-serif'
      };
      setEditorLayers([...editorLayers, newLayer]);
      setSelectedLayerId(newLayer.id);
  };

  const addEmojiLayer = (emoji: string) => {
      const newLayer: EditorLayer = {
          id: Date.now().toString(),
          type: 'emoji',
          content: emoji,
          x: 200,
          y: 200,
          fontSize: 64,
      };
      setEditorLayers([...editorLayers, newLayer]);
      setSelectedLayerId(newLayer.id);
  };

  const addLogoLayer = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          const reader = new FileReader();
          reader.onload = () => {
              const newLayer: EditorLayer = {
                  id: Date.now().toString(),
                  type: 'image',
                  content: reader.result as string,
                  x: 200,
                  y: 200,
                  width: 100,
                  height: 100 // aspect ratio will be skewed if not careful, handled in rendering?
                  // For MVP, fixed square or we load image to get aspect.
              };
              setEditorLayers([...editorLayers, newLayer]);
              setSelectedLayerId(newLayer.id);
          };
          reader.readAsDataURL(file);
      }
      e.target.value = '';
  };

  const updateSelectedLayer = (updates: Partial<EditorLayer>) => {
      if (!selectedLayerId) return;
      setEditorLayers(prev => prev.map(l => l.id === selectedLayerId ? { ...l, ...updates } : l));
  };

  const deleteSelectedLayer = () => {
      if (!selectedLayerId) return;
      setEditorLayers(prev => prev.filter(l => l.id !== selectedLayerId));
      setSelectedLayerId(null);
  };

  const saveEditedImage = async () => {
    if (!editorImageRef.current || !editingImage) return;

    const canvas = document.createElement('canvas');
    const viewportWidth = 400; // UI Width
    const outputWidth = 1080; // High res output
    const scaleFactor = outputWidth / viewportWidth;

    canvas.width = outputWidth;
    canvas.height = outputWidth / editorConfig.aspect;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 1. Draw Background
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.scale(scaleFactor, scaleFactor); // Work in viewport coordinates then scale up
    
    // Clip to viewport rect
    ctx.beginPath();
    ctx.rect(0, 0, viewportWidth, viewportWidth / editorConfig.aspect);
    ctx.clip();

    // Draw Image
    ctx.translate(editorConfig.x, editorConfig.y);
    ctx.scale(editorConfig.zoom, editorConfig.zoom);
    const img = editorImageRef.current;
    
    // CRITICAL: Check if we have image data
    if (img.complete && img.naturalWidth > 0) {
        const renderHeight = (img.naturalHeight / img.naturalWidth) * viewportWidth;
        ctx.drawImage(img, 0, 0, viewportWidth, renderHeight);
    }
    
    ctx.restore(); 
    
    // 2. Draw Layers
    ctx.scale(scaleFactor, scaleFactor); // Scale context for layers

    // We need to handle async image loading for logo layers
    const drawLayer = async (layer: EditorLayer) => {
         ctx.save();
         if (layer.type === 'text') {
             ctx.font = `bold ${layer.fontSize}px Inter, sans-serif`;
             ctx.fillStyle = layer.color || '#fff';
             ctx.textAlign = 'center';
             ctx.textBaseline = 'middle';
             // Shadow for readability
             ctx.shadowColor = 'rgba(0,0,0,0.5)';
             ctx.shadowBlur = 4;
             ctx.fillText(layer.content, layer.x, layer.y);
         } else if (layer.type === 'emoji') {
             ctx.font = `${layer.fontSize}px serif`;
             ctx.textAlign = 'center';
             ctx.textBaseline = 'middle';
             ctx.fillText(layer.content, layer.x, layer.y);
         } else if (layer.type === 'image') {
             const logoImg = new Image();
             logoImg.src = layer.content;
             await new Promise((resolve) => {
                 logoImg.onload = resolve;
                 logoImg.onerror = resolve; // Skip on error
             });
             // Center draw
             const w = layer.width || 100;
             const h = layer.height || 100;
             ctx.drawImage(logoImg, layer.x - w/2, layer.y - h/2, w, h);
         }
         ctx.restore();
    };

    for (const layer of editorLayers) {
        await drawLayer(layer);
    }

    setGeneratedImage(canvas.toDataURL('image/jpeg', 0.9));
    setEditingImage(null);
    setGeneratedVideo(undefined);
  };

  // --- Post Handlers ---
  const openScheduleModal = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setMinutes(tomorrow.getMinutes() - tomorrow.getTimezoneOffset());
    setScheduleDate(tomorrow.toISOString().slice(0, 16));
    setShowScheduleModal(true);
  };

  const confirmSchedule = () => {
      if (!scheduleDate) return;
      handlePost(new Date(scheduleDate));
  };

  const handlePost = async (customDate?: Date, asDraft: boolean = false) => {
    if (asDraft) {
      if (!window.confirm("Do you want to save this post as a draft?")) {
        return;
      }
    }

    if (!content && !asDraft) return;
    
    const isScheduled = !!customDate;
    const finalDate = customDate || new Date();

    // If we are posting now (not scheduling, not drafting), we use the API path
    if (!asDraft && !isScheduled) {
        setIsPosting(true);
        setShowPublishOverlay(true);
        setPublishStatus(selectedPlatforms.reduce((acc, p) => ({...acc, [p]: { status: 'pending' }}), {}));

        try {
            // Parallel execution for all platforms
            await Promise.all(selectedPlatforms.map(async (plat) => {
                const formattedBody = formatContentForPlatform(content, plat);
                let fullPayload = '';
                if (plat === Platform.Instagram) {
                    fullPayload = `${formattedBody}\n\n.\n.\n.\n${hashtags.join(' ')}`;
                } else if (plat === Platform.LinkedIn) {
                    fullPayload = `${formattedBody}\n\n${hashtags.join(' ')}`;
                } else {
                    fullPayload = `${formattedBody} ${hashtags.join(' ')}`;
                }

                // 1. Save to DB first as published (optimistic)
                const postId = Date.now().toString() + Math.random().toString().slice(2,6);
                const postData: Post = {
                    id: postId,
                    content: fullPayload,
                    image: generatedImage,
                    video: generatedVideo,
                    platform: plat,
                    scheduledDate: finalDate,
                    status: 'Published'
                };
                await addPost(postData);

                // 2. Call Cloud Function
                const result = await publishPostToPlatform(plat, fullPayload, generatedImage);

                setPublishStatus(prev => ({
                    ...prev,
                    [plat]: { 
                        status: result.success ? 'success' : 'error',
                        url: result.liveUrl,
                        msg: result.error
                    }
                }));

                // 3. Update DB with live URL if successful
                if (result.success && result.liveUrl) {
                    await updatePost({ ...postData, liveUrl: result.liveUrl });
                }
            }));
        } catch (e) {
            console.error(e);
        } finally {
            setIsPosting(false);
            // Don't close modal immediately so user can see links/errors
        }
        return;
    }

    // Standard Logic for Draft/Schedule (No external API call yet)
    setIsPosting(true);
    try {
      const promises = selectedPlatforms.map(async (plat) => {
        const formattedBody = formatContentForPlatform(content, plat);
        
        let fullPayload = '';
        if (plat === Platform.Instagram) {
            fullPayload = `${formattedBody}\n\n.\n.\n.\n${hashtags.join(' ')}`;
        } else if (plat === Platform.LinkedIn) {
            fullPayload = `${formattedBody}\n\n${hashtags.join(' ')}`;
        } else {
            fullPayload = `${formattedBody} ${hashtags.join(' ')}`;
        }
        
        const isOriginalDraft = editingPostId && plat === originalDraftPlatform;
        const postId = isOriginalDraft ? editingPostId! : Date.now().toString() + Math.random().toString().slice(2,6);

        const postData: Post = {
          id: postId,
          content: fullPayload,
          image: generatedImage,
          video: generatedVideo,
          platform: plat,
          scheduledDate: finalDate,
          status: asDraft ? 'Draft' : 'Scheduled',
        };

        if (isOriginalDraft) {
          await updatePost(postData);
        } else {
          await addPost(postData);
        }
      });

      await Promise.all(promises);

      setTopic('');
      setContent('');
      setHashtags([]);
      setGeneratedImage(undefined);
      setGeneratedVideo(undefined);
      setEditingPostId(null);
      setOriginalDraftPlatform(null);
      setShowScheduleModal(false);
      
      alert(asDraft ? "Drafts saved successfully!" : "Posts scheduled successfully!");

    } catch (e) {
      alert("Failed to process request. Please try again.");
    } finally {
      setIsPosting(false);
    }
  };

  const handleLoadDraft = (draft: Post) => {
      let cleanContent = draft.content;
      if (draft.platform === Platform.Instagram) {
          cleanContent = cleanContent.replace(/\n\n\.\n\.\n\./g, '');
      }
      cleanContent = cleanContent.replace(/#\w+/g, '').trim();

      setContent(cleanContent);
      setTopic(cleanContent); 
      
      const tags = draft.content.match(/#\w+/g) || [];
      setHashtags(tags);
      
      setGeneratedImage(draft.image);
      setGeneratedVideo(draft.video);
      
      setSelectedPlatforms([draft.platform]);
      setPreviewPlatform(draft.platform);
      
      setEditingPostId(draft.id);
      setOriginalDraftPlatform(draft.platform);
      setShowDraftsMenu(false);
  };

  const handleDeleteDraft = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (window.confirm("Are you sure you want to delete this draft?")) {
        await deletePost(id);
        if (editingPostId === id) {
            setEditingPostId(null);
            setOriginalDraftPlatform(null);
            setContent('');
            setHashtags([]);
            setGeneratedImage(undefined);
            setGeneratedVideo(undefined);
        }
    }
  };

  const saveToLocalStorage = (newTemplates: Template[]) => {
    localStorage.setItem('socialflow_templates', JSON.stringify(newTemplates));
    setTemplates(newTemplates);
  };

  const handleSaveTemplate = () => {
    if (!newTemplateName.trim()) return;
    const newTemplate: Template = {
      id: Date.now().toString(),
      name: newTemplateName,
      content,
      hashtags,
      image: generatedImage,
      video: generatedVideo,
      platform: previewPlatform
    };
    saveToLocalStorage([...templates, newTemplate]);
    setIsSavingTemplate(false);
    setNewTemplateName('');
    setShowTemplateMenu(false);
    alert('Template saved successfully!');
  };

  const handleDeleteTemplate = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (window.confirm("Are you sure you want to delete this template?")) {
      const filtered = templates.filter(t => t.id !== id);
      saveToLocalStorage(filtered);
    }
  };

  const handleLoadTemplate = (t: Template) => {
    setContent(t.content);
    setHashtags(t.hashtags);
    setGeneratedImage(t.image);
    setGeneratedVideo(t.video);
    setSelectedPlatforms([t.platform]);
    setPreviewPlatform(t.platform);
    setEditingPostId(null);
    setOriginalDraftPlatform(null);
    setShowTemplateMenu(false);
  };

  const resetEditor = () => {
      setTopic('');
      setContent('');
      setHashtags([]);
      setGeneratedImage(undefined);
      setGeneratedVideo(undefined);
      setEditingPostId(null);
      setOriginalDraftPlatform(null);
      setShowPublishOverlay(false);
      setPublishStatus({});
  };

  return (
    <div className="flex flex-col lg:flex-row h-full gap-6 p-4 lg:p-6 max-w-7xl mx-auto relative">
      
      {/* LEFT PANEL */}
      <div className="flex-1 flex flex-col gap-6 overflow-y-auto">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                  <Wand2 className="w-5 h-5 text-purple-600" />
                  Content Studio
              </h2>
              {editingPostId && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 text-xs font-medium border border-amber-100 flex items-center gap-1.5">
                   <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                    </span>
                    Editing Draft
                </span>
              )}
            </div>
            
            <div className="flex items-center gap-2">
                {/* Drafts & Templates Menus */}
                <div className="relative">
                    <Tooltip content="Review and edit saved drafts">
                        <button 
                        onClick={() => { setShowDraftsMenu(!showDraftsMenu); setShowTemplateMenu(false); }}
                        className={`flex items-center gap-2 text-sm font-medium px-3 py-1.5 rounded-lg transition-all border ${showDraftsMenu ? 'bg-purple-50 text-purple-700 border-purple-200' : 'text-gray-600 hover:text-purple-600 bg-gray-50 hover:bg-purple-50 border-transparent hover:border-purple-100'}`}
                        >
                        <FileText size={16} />
                        Drafts
                        {drafts.length > 0 && <span className="bg-purple-600 text-white text-[10px] px-1.5 rounded-full">{drafts.length}</span>}
                        <ChevronDown size={14} className={`transition-transform duration-200 ${showDraftsMenu ? 'rotate-180' : ''}`} />
                        </button>
                    </Tooltip>
                    {showDraftsMenu && (
                    <div className="absolute right-0 top-full mt-2 w-72 bg-white rounded-xl shadow-xl border border-gray-100 z-30 overflow-hidden animate-in fade-in zoom-in-95 origin-top-right">
                        <div className="p-3 border-b border-gray-50 bg-gray-50/50">
                            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Unpublished Drafts</h4>
                        </div>
                        <div className="max-h-64 overflow-y-auto p-1 custom-scrollbar">
                        {drafts.length === 0 ? (
                            <div className="p-6 text-center">
                            <FileText className="w-8 h-8 text-gray-200 mx-auto mb-2" />
                            <p className="text-gray-400 text-xs">No drafts found.</p>
                            </div>
                        ) : (
                            drafts.map(draft => (
                                <div key={draft.id} className={`group flex items-center justify-between p-2 hover:bg-gray-50 rounded-lg cursor-pointer transition-colors ${draft.id === editingPostId ? 'bg-purple-50 ring-1 ring-purple-100' : ''}`} onClick={() => handleLoadDraft(draft)}>
                                    <div className="min-w-0">
                                        <div className="text-sm font-medium text-gray-700 truncate">{draft.content || 'Untitled Draft'}</div>
                                        <div className="text-xs text-gray-400 truncate w-32">{new Date(parseInt(draft.id)).toLocaleDateString()}</div>
                                    </div>
                                    <button onClick={(e) => handleDeleteDraft(e, draft.id)} className="opacity-0 group-hover:opacity-100 p-1.5 text-gray-400 hover:text-red-500 rounded"><Trash2 size={14} /></button>
                                </div>
                            ))
                        )}
                        </div>
                    </div>
                    )}
                </div>

                <div className="relative">
                    <Tooltip content="Save and load post templates">
                        <button 
                        onClick={() => { setShowTemplateMenu(!showTemplateMenu); setShowDraftsMenu(false); }}
                        className={`flex items-center gap-2 text-sm font-medium px-3 py-1.5 rounded-lg transition-all border ${showTemplateMenu ? 'bg-purple-50 text-purple-700 border-purple-200' : 'text-gray-600 hover:text-purple-600 bg-gray-50 hover:bg-purple-50 border-transparent hover:border-purple-100'}`}
                        >
                        <LayoutTemplate size={16} />
                        Templates
                        <ChevronDown size={14} className={`transition-transform duration-200 ${showTemplateMenu ? 'rotate-180' : ''}`} />
                        </button>
                    </Tooltip>
                    {showTemplateMenu && (
                    <div className="absolute right-0 top-full mt-2 w-72 bg-white rounded-xl shadow-xl border border-gray-100 z-30 overflow-hidden animate-in fade-in zoom-in-95 origin-top-right">
                        <div className="p-3 border-b border-gray-50 bg-gray-50/50">
                            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Saved Templates</h4>
                            {isSavingTemplate ? (
                            <div className="flex gap-2">
                                <input className="flex-1 text-sm border rounded px-2 py-1" placeholder="Name" value={newTemplateName} onChange={e => setNewTemplateName(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSaveTemplate()} />
                                <button onClick={handleSaveTemplate} className="p-1.5 bg-purple-600 text-white rounded"><Check size={14} /></button>
                                <button onClick={() => setIsSavingTemplate(false)} className="p-1.5 bg-gray-200 text-gray-600 rounded"><X size={14} /></button>
                            </div>
                            ) : (
                            <button onClick={() => setIsSavingTemplate(true)} className="w-full flex items-center justify-center gap-2 text-xs font-medium bg-white border border-dashed text-gray-500 py-2 rounded-lg hover:border-purple-300 hover:text-purple-600 transition-all"><Plus size={14} /> Save current</button>
                            )}
                        </div>
                        <div className="max-h-64 overflow-y-auto p-1 custom-scrollbar">
                        {templates.map(t => (
                            <div key={t.id} className="group flex items-center justify-between p-2 hover:bg-gray-50 rounded-lg cursor-pointer" onClick={() => handleLoadTemplate(t)}>
                                <div className="text-sm font-medium text-gray-700 truncate">{t.name}</div>
                                <button onClick={(e) => handleDeleteTemplate(e, t.id)} className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-red-500 rounded"><Trash2 size={14} /></button>
                            </div>
                        ))}
                        </div>
                    </div>
                    )}
                </div>
            </div>
          </div>

          {/* Platform Selector */}
          <div className="mb-6">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 px-1">Select Channels</p>
            <div className="flex gap-3 overflow-x-auto pb-2">
                {Object.values(Platform).map((p) => {
                const PConfig = PLATFORM_CONFIG[p];
                const isSelected = selectedPlatforms.includes(p);
                return (
                    <Tooltip key={p} content={`Toggle ${p}`} position="top">
                    <button
                        onClick={() => togglePlatform(p)}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border transition-all whitespace-nowrap relative ${
                        isSelected ? `${PConfig.bgColor} ${PConfig.color} border-${PConfig.color.split('-')[1]}-200 ring-2 ring-offset-1 ring-${PConfig.color.split('-')[1]}-100 shadow-sm` : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'}`}
                    >
                        <PConfig.icon size={18} />
                        <span className="font-medium">{p}</span>
                        {isSelected && <CheckCircle2 size={16} className="ml-1 opacity-60" />}
                    </button>
                    </Tooltip>
                );
                })}
            </div>
          </div>

          {/* Generator */}
          <div className="space-y-4">
            <div>
                 <div className="flex justify-between items-center mb-2">
                    <label className="block text-sm font-medium text-gray-700">Content Generator</label>
                 </div>
                 <div className="border border-gray-200 rounded-xl bg-white shadow-sm overflow-hidden focus-within:ring-2 focus-within:ring-purple-500 focus-within:border-transparent transition-all">
                    <textarea
                      className="w-full p-4 border-none resize-none h-24 text-gray-700 placeholder-gray-400 focus:ring-0"
                      placeholder="What's this post about?"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                    />
                    <div className="bg-gray-50 px-3 py-2 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100">
                        <div className="flex items-center gap-2 flex-wrap">
                            <select value={tone} onChange={(e) => setTone(e.target.value)} className="bg-white border border-gray-200 text-gray-700 text-xs font-medium py-1.5 px-2 rounded-lg cursor-pointer">
                                {TONES.map(t => <option key={t} value={t}>{t} Tone</option>)}
                            </select>
                            <select value={framework} onChange={(e) => setFramework(e.target.value)} className="bg-white border border-gray-200 text-gray-700 text-xs font-medium py-1.5 px-2 rounded-lg cursor-pointer">
                                {FRAMEWORKS.map(f => <option key={f} value={f}>{f} Framework</option>)}
                            </select>
                        </div>
                        <button onClick={handleGenerateText} disabled={!topic || isGeneratingText} className="bg-purple-600 text-white px-4 py-1.5 rounded-lg text-xs font-bold hover:bg-purple-700 transition-colors disabled:opacity-50 flex items-center gap-2 shadow-sm">
                            {isGeneratingText ? <Loader2 className="animate-spin w-3 h-3" /> : <Sparkles className="w-3 h-3" />} Generate
                        </button>
                    </div>
                 </div>
            </div>

            {/* Editor & Shortener */}
            <div className={`transition-all duration-500 ${content ? 'opacity-100' : 'opacity-50 grayscale'}`}>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-sm font-medium text-gray-700">Caption</label>
                <div className="flex gap-2">
                    <Tooltip content="Auto-shorten URLs in text">
                        <button onClick={handleShortenLinks} disabled={!content || isShortening} className="text-xs flex items-center gap-1 text-blue-600 hover:text-blue-700 font-medium">
                            {isShortening ? <Loader2 className="animate-spin w-3 h-3" /> : <Link2 className="w-3 h-3" />} Shorten Links
                        </button>
                    </Tooltip>
                    <Tooltip content="Rewrite to improve engagement">
                      <button onClick={handleOptimize} disabled={!content || isOptimizing} className="text-xs flex items-center gap-1 text-purple-600 hover:text-purple-700 font-medium">
                          {isOptimizing ? <Loader2 className="animate-spin w-3 h-3" /> : <RefreshCw className="w-3 h-3" />} Rewrite
                      </button>
                    </Tooltip>
                    <button className="text-xs flex items-center gap-1 text-gray-500 hover:text-gray-700"><Copy className="w-3 h-3" /> Copy</button>
                </div>
              </div>
              <textarea
                className="w-full p-4 rounded-xl border border-gray-200 focus:ring-2 focus:ring-purple-500 focus:border-transparent min-h-[150px] text-gray-700"
                value={content}
                onChange={(e) => setContent(e.target.value)}
              />
              <div className="flex justify-between mt-2 text-xs text-gray-400">
                <span>Limit: {currentPlatformConfig.limit} chars</span>
                <span className={`${content.length > currentPlatformConfig.limit ? 'text-red-500' : ''}`}>{content.length} / {currentPlatformConfig.limit}</span>
              </div>
            </div>

            <div>
               <label className="block text-sm font-medium text-gray-700 mb-1">Hashtags</label>
               <input type="text" className="w-full p-3 rounded-lg border border-gray-200 text-blue-600" value={hashtags.join(' ')} onChange={(e) => setHashtags(e.target.value.split(' '))} />
            </div>

            {/* Media */}
            <div className="pt-4 border-t border-gray-100">
                <label className="block text-sm font-medium text-gray-700 mb-2">Visuals</label>
                <div className="flex gap-4 flex-wrap">
                      <button onClick={handleGenerateImage} disabled={isGeneratingImage} className="flex-1 min-w-[120px] py-3 px-4 rounded-xl border border-purple-200 bg-purple-50 text-purple-700 font-medium hover:bg-purple-100 transition-colors flex items-center justify-center gap-2">
                          {isGeneratingImage ? <Loader2 className="animate-spin w-5 h-5" /> : <Sparkles className="w-5 h-5" />} AI Image
                      </button>
                      <button onClick={handleOpenStockModal} className="flex-1 min-w-[120px] py-3 px-4 rounded-xl border border-blue-200 bg-blue-50 text-blue-700 font-medium hover:bg-blue-100 transition-colors flex items-center justify-center gap-2">
                          <ImageIcon className="w-5 h-5" /> Stock
                      </button>
                      <button onClick={handleGenerateVideo} disabled={isGeneratingVideo} className="flex-1 min-w-[120px] py-3 px-4 rounded-xl border border-pink-200 bg-pink-50 text-pink-700 font-medium hover:bg-pink-100 transition-colors flex items-center justify-center gap-2">
                          {isGeneratingVideo ? <Loader2 className="animate-spin w-5 h-5" /> : <Video className="w-5 h-5" />} AI Video
                      </button>
                      <label className="flex-1 min-w-[120px] py-3 px-4 rounded-xl border border-gray-200 bg-white text-gray-600 font-medium hover:bg-gray-50 transition-colors flex items-center justify-center gap-2 cursor-pointer">
                          <input type="file" className="hidden" accept="image/*" onChange={handleFileSelect} />
                          <span className="text-2xl font-light">+</span> Upload
                      </label>
                </div>
            </div>
            
            {generatedImage && !generatedVideo && (
                 <div className="mt-4">
                     <button onClick={() => openEditor(generatedImage)} className="w-full py-2 bg-gray-900 text-white rounded-lg flex items-center justify-center gap-2 hover:bg-gray-800 transition-colors">
                         <Palette size={16} /> Open Visual Designer
                     </button>
                 </div>
            )}

          </div>
        </div>

        {/* Action Bar */}
        <div className="flex justify-end gap-3 pb-8">
            <button onClick={() => handlePost(undefined, true)} disabled={isPosting || !content} className="px-6 py-3 rounded-xl border border-gray-200 bg-white font-semibold text-gray-600 hover:bg-gray-50 flex items-center gap-2 disabled:opacity-50">
                {isPosting ? <Loader2 className="animate-spin w-5 h-5" /> : <Save className="w-5 h-5" />} Save Draft
            </button>
            <button onClick={openScheduleModal} disabled={isPosting || !content} className="px-6 py-3 rounded-xl border border-gray-200 bg-white font-semibold text-gray-600 hover:bg-gray-50 flex items-center gap-2 disabled:opacity-50">
                <Calendar className="w-5 h-5" /> Schedule
            </button>
            <button onClick={() => handlePost()} disabled={isPosting || !content} className="px-6 py-3 rounded-xl bg-purple-600 text-white font-semibold shadow-lg shadow-purple-200 hover:bg-purple-700 transition-all flex items-center gap-2 disabled:opacity-50">
                {isPosting ? <Loader2 className="animate-spin w-5 h-5" /> : <Send className="w-5 h-5" />} Post Now
            </button>
        </div>
      </div>

      {/* RIGHT PANEL - PREVIEW */}
      <div className="lg:w-[450px] flex-shrink-0 flex flex-col">
        <div className="sticky top-6">
            <h3 className="text-gray-500 font-medium uppercase text-xs tracking-wider mb-4">Live Preview</h3>
            <div className="bg-gray-200 rounded-3xl p-6 min-h-[600px] flex items-center justify-center border-4 border-white shadow-xl transition-all">
                 <PostPreview platform={previewPlatform} content={previewContent} hashtags={hashtags} image={generatedImage} video={generatedVideo} />
            </div>
            <div className="mt-4 text-center text-gray-400 text-sm">Preview mode for {previewPlatform}</div>
        </div>
      </div>

      {/* PUBLISH OVERLAY */}
      {showPublishOverlay && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
             <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in">
                 <div className="p-6 bg-gray-50 border-b border-gray-100">
                     <div className="flex justify-between items-center mb-2">
                        <h3 className="text-xl font-bold text-gray-900">Publishing Posts...</h3>
                        {!isPosting && <button onClick={resetEditor} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>}
                     </div>
                     <p className="text-sm text-gray-500">Do not close this window until the process is complete.</p>
                 </div>
                 <div className="p-6 space-y-4">
                    {selectedPlatforms.map(p => {
                        const status = publishStatus[p];
                        const PConfig = PLATFORM_CONFIG[p];
                        
                        return (
                            <div key={p} className="flex items-center justify-between p-3 rounded-xl border border-gray-100 bg-white shadow-sm">
                                <div className="flex items-center gap-3">
                                    <div className={`p-2 rounded-lg ${PConfig.bgColor}`}>
                                        <PConfig.icon size={20} className={PConfig.color} />
                                    </div>
                                    <div>
                                        <p className="font-bold text-gray-800">{p}</p>
                                        <p className="text-xs text-gray-500">
                                            {status.status === 'pending' && 'Connecting to API...'}
                                            {status.status === 'success' && 'Published successfully'}
                                            {status.status === 'error' && 'Failed to publish'}
                                        </p>
                                    </div>
                                </div>
                                <div>
                                    {status.status === 'pending' && <Loader2 className="animate-spin text-purple-600" size={20} />}
                                    {status.status === 'success' && (
                                        <a href={status.url || '#'} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-xs font-bold text-blue-600 bg-blue-50 px-3 py-1.5 rounded-lg hover:bg-blue-100">
                                            View <ExternalLink size={12} />
                                        </a>
                                    )}
                                    {status.status === 'error' && (
                                        <Tooltip content={status.msg || "Unknown error"}>
                                            <div className="text-red-500 bg-red-50 p-1.5 rounded-lg cursor-help">
                                                <AlertTriangle size={18} />
                                            </div>
                                        </Tooltip>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                 </div>
                 {!isPosting && (
                    <div className="p-6 bg-gray-50 border-t border-gray-100 text-center">
                        <button onClick={resetEditor} className="bg-gray-900 text-white px-8 py-2.5 rounded-xl font-bold hover:bg-gray-800 transition-colors">
                            Done
                        </button>
                    </div>
                 )}
             </div>
        </div>
      )}

      {/* SCHEDULE MODAL */}
      {showScheduleModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in">
                <div className="p-4 border-b border-gray-100 flex justify-between items-center">
                    <h3 className="font-bold text-gray-800 flex items-center gap-2"><Clock className="w-5 h-5 text-purple-600" /> Schedule</h3>
                    <button onClick={() => setShowScheduleModal(false)}><X size={20} className="text-gray-400" /></button>
                </div>
                <div className="p-6 space-y-4">
                    <p className="text-gray-500 text-sm">Choose a date and time to publish.</p>
                    <input type="datetime-local" className="w-full p-3 border border-gray-200 rounded-xl" value={scheduleDate} onChange={(e) => setScheduleDate(e.target.value)} />
                    <div className="flex justify-end gap-3 mt-4">
                        <button onClick={() => setShowScheduleModal(false)} className="px-4 py-2 text-gray-600 font-medium hover:bg-gray-50 rounded-lg">Cancel</button>
                        <button onClick={confirmSchedule} disabled={isPosting} className="px-4 py-2 bg-purple-600 text-white font-medium rounded-lg hover:bg-purple-700">{isPosting ? <Loader2 className="animate-spin w-4 h-4" /> : 'Confirm'}</button>
                    </div>
                </div>
            </div>
        </div>
      )}

      {showStockModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
             <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl h-[80vh] flex flex-col overflow-hidden animate-in fade-in zoom-in duration-200">
                <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                    <h3 className="font-bold text-gray-800 flex items-center gap-2"><ImageIcon size={18} /> Stock Media</h3>
                    <button onClick={() => setShowStockModal(false)}><X size={20} className="text-gray-400" /></button>
                </div>
                <div className="p-4 border-b border-gray-100 flex gap-3">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input type="text" className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 text-sm" placeholder="Search..." value={stockQuery} onChange={(e) => setStockQuery(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSearchStock(stockQuery)} />
                    </div>
                    <button onClick={() => handleSearchStock(stockQuery)} disabled={isSearchingStock} className="px-5 py-2.5 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 flex items-center gap-2 text-sm">{isSearchingStock ? <Loader2 className="animate-spin w-4 h-4" /> : 'Search'}</button>
                </div>
                <div className="flex-1 overflow-y-auto p-4 bg-gray-50/50 custom-scrollbar">
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {stockImages.map((img) => (
                            <div key={img.id} className="group relative aspect-[4/3] rounded-lg overflow-hidden bg-gray-200 cursor-pointer" onClick={() => handleSelectStockImage(img.url)}>
                                <img src={img.url} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                                {isDownloadingImage ? (
                                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                                        <Loader2 className="animate-spin text-white" />
                                    </div>
                                ) : (
                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-2 text-white text-xs">{img.photographer}</div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
             </div>
        </div>
      )}

      {/* VISUAL DESIGNER MODAL */}
      {editingImage && (
        <div className="fixed inset-0 bg-[#0F172A] z-50 flex flex-col animate-in fade-in duration-200" onMouseUp={handleEditorMouseUp} onMouseLeave={handleEditorMouseUp}>
           {/* Editor Header */}
           <div className="h-16 border-b border-gray-800 bg-[#1E293B] flex items-center justify-between px-6">
              <div className="flex items-center gap-2 text-white font-bold">
                  <Palette className="w-5 h-5 text-purple-500" />
                  <span>Visual Designer</span>
              </div>
              <div className="flex items-center gap-3">
                  <button onClick={() => setEditingImage(null)} className="px-4 py-2 text-gray-400 hover:text-white text-sm font-medium">Cancel</button>
                  <button onClick={saveEditedImage} className="px-5 py-2 bg-purple-600 text-white rounded-lg text-sm font-bold hover:bg-purple-700 flex items-center gap-2">
                      <Check size={16} /> Apply
                  </button>
              </div>
           </div>

           <div className="flex-1 flex overflow-hidden">
               {/* Tool Sidebar */}
               <div className="w-20 bg-[#1E293B] border-r border-gray-800 flex flex-col items-center py-6 gap-6">
                   <button onClick={() => setEditorTab('adjust')} className={`p-3 rounded-xl flex flex-col items-center gap-1 text-[10px] ${editorTab === 'adjust' ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white hover:bg-gray-800'}`}>
                       <Crop size={24} /> Adjust
                   </button>
                   <button onClick={() => setEditorTab('text')} className={`p-3 rounded-xl flex flex-col items-center gap-1 text-[10px] ${editorTab === 'text' ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white hover:bg-gray-800'}`}>
                       <TypeIcon size={24} /> Text
                   </button>
                   <button onClick={() => setEditorTab('stickers')} className={`p-3 rounded-xl flex flex-col items-center gap-1 text-[10px] ${editorTab === 'stickers' ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white hover:bg-gray-800'}`}>
                       <Smile size={24} /> Elements
                   </button>
               </div>

               {/* Property Panel (Contextual) */}
               <div className="w-64 bg-[#1E293B] border-r border-gray-800 p-4 overflow-y-auto">
                   {editorTab === 'adjust' && (
                       <div className="space-y-6">
                           <h3 className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-4">Canvas</h3>
                           <div className="space-y-4">
                               <div className="text-gray-300 text-sm font-medium">Aspect Ratio</div>
                               <div className="grid grid-cols-3 gap-2">
                                   {[1, 1.91, 0.8].map(ratio => (
                                       <button key={ratio} onClick={() => setEditorConfig(p => ({...p, aspect: ratio}))} className={`p-2 rounded border text-xs ${editorConfig.aspect === ratio ? 'border-purple-500 bg-purple-500/20 text-white' : 'border-gray-700 text-gray-400 hover:bg-gray-800'}`}>
                                           {ratio === 1 ? '1:1' : ratio === 1.91 ? '16:9' : '4:5'}
                                       </button>
                                   ))}
                               </div>
                           </div>
                           <div className="space-y-2">
                               <div className="text-gray-300 text-sm font-medium">Zoom</div>
                               <input type="range" min="1" max="3" step="0.05" value={editorConfig.zoom} onChange={e => setEditorConfig(p => ({...p, zoom: parseFloat(e.target.value)}))} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-purple-500" />
                           </div>
                       </div>
                   )}

                   {editorTab === 'text' && (
                       <div className="space-y-6">
                           <button onClick={addTextLayer} className="w-full py-3 bg-gray-800 border border-gray-700 text-white rounded-lg hover:bg-gray-700 flex items-center justify-center gap-2 text-sm font-bold">
                               <Plus size={16} /> Add Heading
                           </button>
                           {selectedLayerId && editorLayers.find(l => l.id === selectedLayerId)?.type === 'text' && (
                               <div className="space-y-4 pt-4 border-t border-gray-700 animate-in slide-in-from-left-4">
                                   <div>
                                       <label className="text-xs text-gray-500 mb-1 block">Content</label>
                                       <input 
                                         type="text" 
                                         value={editorLayers.find(l => l.id === selectedLayerId)?.content} 
                                         onChange={e => updateSelectedLayer({ content: e.target.value })}
                                         className="w-full bg-gray-900 border border-gray-700 rounded p-2 text-white text-sm"
                                       />
                                   </div>
                                   <div>
                                       <label className="text-xs text-gray-500 mb-1 block">Color</label>
                                       <div className="flex gap-2 flex-wrap">
                                           {COLORS.map(c => (
                                               <button 
                                                 key={c}
                                                 onClick={() => updateSelectedLayer({ color: c })}
                                                 className="w-6 h-6 rounded-full border border-gray-600"
                                                 style={{ backgroundColor: c }}
                                               />
                                           ))}
                                       </div>
                                   </div>
                                   <div>
                                       <label className="text-xs text-gray-500 mb-1 block">Size</label>
                                       <input type="range" min="12" max="120" value={editorLayers.find(l => l.id === selectedLayerId)?.fontSize} onChange={e => updateSelectedLayer({ fontSize: parseInt(e.target.value) })} className="w-full h-1 bg-gray-700 accent-purple-500" />
                                   </div>
                                   <button onClick={deleteSelectedLayer} className="text-red-400 text-xs flex items-center gap-1 hover:text-red-300"><Trash2 size={12} /> Remove Layer</button>
                               </div>
                           )}
                       </div>
                   )}

                   {editorTab === 'stickers' && (
                       <div className="space-y-6">
                           <div>
                               <label className="block text-gray-400 text-xs font-bold uppercase mb-3">Emojis</label>
                               <div className="grid grid-cols-4 gap-2">
                                   {EMOJIS.map(emoji => (
                                       <button key={emoji} onClick={() => addEmojiLayer(emoji)} className="text-2xl p-2 hover:bg-gray-800 rounded bg-gray-900/50">{emoji}</button>
                                   ))}
                               </div>
                           </div>
                           <div>
                               <label className="block text-gray-400 text-xs font-bold uppercase mb-3">Upload Logo</label>
                               <label className="w-full py-8 border-2 border-dashed border-gray-700 rounded-lg flex flex-col items-center justify-center text-gray-500 hover:text-gray-300 hover:border-gray-500 cursor-pointer transition-colors">
                                   <Upload size={24} className="mb-2" />
                                   <span className="text-xs">Click to upload PNG</span>
                                   <input type="file" accept="image/png,image/jpeg" className="hidden" onChange={addLogoLayer} />
                               </label>
                           </div>
                           {selectedLayerId && (
                                <div className="pt-4 border-t border-gray-700">
                                    <button onClick={deleteSelectedLayer} className="text-red-400 text-xs flex items-center gap-1 hover:text-red-300"><Trash2 size={12} /> Remove Selected</button>
                                </div>
                           )}
                       </div>
                   )}
               </div>

               {/* Canvas Viewport */}
               <div className="flex-1 bg-[#0F172A] flex items-center justify-center overflow-hidden relative" onMouseDown={handleEditorMouseDown} onMouseMove={handleEditorMouseMove}>
                   <div 
                        ref={editorContainerRef}
                        className="relative shadow-2xl"
                        style={{ 
                            width: '400px', 
                            height: `${400 / editorConfig.aspect}px`,
                            border: '1px solid rgba(255,255,255,0.1)',
                            overflow: 'hidden', // Masking
                            backgroundColor: '#000'
                        }}
                   >
                       {/* Background Layer */}
                       <div 
                            style={{
                                width: '100%',
                                height: 'auto',
                                transformOrigin: '0 0',
                                transform: `translate(${editorConfig.x}px, ${editorConfig.y}px) scale(${editorConfig.zoom})`,
                                pointerEvents: 'none' // Let mouse events pass through to container for generic drag
                            }}
                       >
                            <img ref={editorImageRef} src={editingImage} className="w-full max-w-none block" draggable={false} />
                       </div>

                       {/* Overlays */}
                       {editorLayers.map(layer => (
                           <div 
                                key={layer.id}
                                onMouseDown={(e) => handleLayerMouseDown(e, layer.id)}
                                style={{
                                    position: 'absolute',
                                    left: layer.x,
                                    top: layer.y,
                                    transform: 'translate(-50%, -50%)', // Center anchor
                                    cursor: 'move',
                                    border: selectedLayerId === layer.id ? '2px dashed #8B5CF6' : '2px solid transparent',
                                    padding: '4px'
                                }}
                           >
                               {layer.type === 'text' && (
                                   <div style={{ color: layer.color, fontSize: `${layer.fontSize}px`, fontFamily: 'Inter, sans-serif', fontWeight: 'bold', textShadow: '0 2px 4px rgba(0,0,0,0.5)', whiteSpace: 'nowrap' }}>
                                       {layer.content}
                                   </div>
                               )}
                               {layer.type === 'emoji' && (
                                   <div style={{ fontSize: `${layer.fontSize}px`, lineHeight: 1 }}>
                                       {layer.content}
                                   </div>
                               )}
                               {layer.type === 'image' && (
                                   <img src={layer.content} style={{ width: '100px', height: '100px', objectFit: 'contain' }} draggable={false} />
                               )}
                           </div>
                       ))}
                   </div>

                   {/* Controls Hint */}
                   <div className="absolute bottom-6 bg-black/50 text-white text-xs px-3 py-1.5 rounded-full backdrop-blur-sm pointer-events-none">
                       {selectedLayerId ? 'Dragging Element' : 'Dragging Canvas'}
                   </div>
               </div>
           </div>
        </div>
      )}

    </div>
  );
};

export default CreatePost;