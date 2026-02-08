export interface PriceList {
  id: number;
  name: string;
  filename: string;
  discount_percent: number;
  additional_discount_percent: number;
  created_at: string;
  item_count?: number;
}

export interface PriceListItem {
  id: number;
  price_list_id: number;
  article_number: string;
  description: string;
  list_price: number;
  ek: number;
}

export interface Article {
  id: number;
  article_number: string;
  description: string;
  list_price: number;
  ek: number;
  price_list_id: number | null;
  price_list_name?: string;
  created_at: string;
}

export interface Project {
  id: number;
  name: string;
  customer: string;
  default_hourly_rate: number;
  default_surcharge: number;
  created_at: string;
  updated_at: string;
  title_count?: number;
  total_vk?: number;
}

export interface Title {
  id: number;
  project_id: number;
  name: string;
  position: number;
  created_at: string;
}

export interface LineItem {
  id: number;
  title_id: number;
  article_number: string;
  description: string;
  quantity: number;
  ek: number;
  surcharge: number;
  time_minutes: number;
  hourly_rate: number;
  position: number;
  created_at: string;
  // Computed fields from backend
  vk: number;
  labor: number;
  gp_unit: number;
  vk_total: number;
  time_total: number;
}

export interface UploadPreview {
  filename: string;
  filepath: string;
  columns: string[];
  rows: (string | number | null)[][];
}

export interface ProjectSummary {
  project: Project;
  titles: {
    title_id: number;
    title_name: string;
    total_ek: number;
    total_vk: number;
    total_minutes: number;
    material_margin: number;
    deckungsbeitrag: number;
    deckungsbeitrag_percent: number;
  }[];
  total_ek: number;
  total_vk: number;
  total_minutes: number;
  total_hours: number;
  total_days: number;
  total_weeks: number;
  total_labor: number;
  material_margin: number;
  internal_labor_cost: number;
  deckungsbeitrag: number;
  deckungsbeitrag_percent: number;
  internal_hourly_rate: number;
}
