export interface MediaAsset {
  id: string;
  title: string;
  resolution: string;
  fileKey: string;
  streamUrl?: string;
  thumbnailKey?: string;
  venue?: string;
  supplier?: string;
  year?: number;
  month?: number;
  quality?: string;
  eventId: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Event {
  id: string;
  title: string;
  description?: string;
  eventDate: string;
  status: 'LIVE' | 'UPCOMING' | 'ARCHIVED';
  featured: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Supplier {
  id: string;
  name: string;
  contactEmail?: string;
  contactPhone?: string;
}
