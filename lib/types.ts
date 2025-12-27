export interface Offer {
  id: string
  title: string
  description: string
  image: string
  discount: string
  originalPrice?: number
  discountedPrice?: number
  brand: string
  category: string
  productType?: string
  expiryDate: string
  isPopular?: boolean
  isFeatured?: boolean
  isHot?: boolean
  isHidden?: boolean
  location: string
  terms: string[]
  capacity?: string
  searchTerms?: string[]
  imagePath?: string
  offerName?: string
  modelNumber?: string
}

export interface Brand {
  id: string
  name: string
  logo: string
  category: string
  offersCount: number
}

export interface Category {
  id: string
  name: string
  icon: string
  offersCount: number
}

export interface ProductModel {
  before_price: number | null
  offer_price: number
  capacity: string
  model_number: string
}

export interface ProductData {
  product_name: string
  search: string[]
  models: ProductModel[]
  image_path: string
}
