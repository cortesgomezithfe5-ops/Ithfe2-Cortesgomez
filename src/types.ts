export interface VideoItem {
  id: string;
  title: string;
  channel: string;
  channelId: string;
  views: string;
  published: string;
  duration: string;
  thumbnail: string;
}

export interface VideoDetails extends VideoItem {
  description: string;
  related: VideoItem[];
}

export interface WebResultItem {
  title: string;
  url: string;
  displayUrl: string;
  snippet: string;
}

export interface NewsResultItem {
  title: string;
  url: string;
  source: string;
  published: string;
}

export interface ImageResultItem {
  title: string;
  thumbUrl: string;
  fullUrl: string;
  pageUrl: string;
}

export interface WikiKnowledgeCard {
  title: string;
  description: string;
  extract: string;
  url: string;
  thumbUrl?: string;
}

export interface SearchResponse {
  query: string;
  type: 'web' | 'news' | 'images';
  knowledge: WikiKnowledgeCard | null;
  webResults: WebResultItem[];
  newsResults: NewsResultItem[];
  imageResults: ImageResultItem[];
}

export interface ReadablePage {
  title: string;
  url: string;
  paragraphs: string[];
}

export interface SavedLink {
  title: string;
  url: string;
  displayUrl: string;
  savedAt: string;
}
