export type FrameShape =
  | "rectangle"
  | "rounded"
  | "circle"
  | "oval"
  | "arch"
  | "hexagon"
  | "diamond"
  | "polaroid";

export type FrameSize = "compact" | "medium" | "wide";
export type FrameAlign = "left" | "center" | "right";
export type FrameBorder = "none" | "thin" | "mat";

export interface ImageFrameConfig {
  shape: FrameShape;
  size: FrameSize;
  align: FrameAlign;
  border: FrameBorder;
}

export type PostBlock =
  | {
      id: string;
      type: "paragraph";
      text: string;
    }
  | {
      id: string;
      type: "heading";
      level: 2 | 3;
      text: string;
    }
  | {
      id: string;
      type: "quote";
      text: string;
      attribution?: string;
    }
  | {
      id: string;
      type: "divider";
    }
  | {
      id: string;
      type: "image";
      src: string;
      alt: string;
      caption?: string;
      frame: ImageFrameConfig;
    };

export interface User {
  id: string;
  username: string;
  displayName: string;
  passwordHash: string;
  createdAt: string;
}

export interface SessionUser {
  id: string;
  username: string;
  displayName: string;
}

export interface Post {
  id: string;
  title: string;
  subtitle: string;
  excerpt: string;
  author: string;
  authorId?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  readingTimeMinutes: number;
  likes: number;
  blocks: PostBlock[];
}

export interface CreatePostInput {
  title: string;
  subtitle?: string;
  excerpt?: string;
  author: string;
  authorId?: string;
  tags: string[];
  blocks: PostBlock[];
}
