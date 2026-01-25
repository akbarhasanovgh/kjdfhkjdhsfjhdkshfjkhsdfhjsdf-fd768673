// In-memory cache utility for runtime caching

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
}

class MemoryCache {
  private cache = new Map<string, CacheEntry<unknown>>();
  private readonly maxSize = 100;

  set<T>(key: string, data: T, ttlMs: number = 300000): void {
    // Evict oldest entries if cache is full
    if (this.cache.size >= this.maxSize) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey) this.cache.delete(oldestKey);
    }

    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl: ttlMs,
    });
  }

  get<T>(key: string): T | null {
    const entry = this.cache.get(key) as CacheEntry<T> | undefined;
    
    if (!entry) return null;

    // Check if expired
    if (Date.now() - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      return null;
    }

    return entry.data;
  }

  has(key: string): boolean {
    return this.get(key) !== null;
  }

  delete(key: string): void {
    this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
  }

  // Get cache stats
  stats(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
    };
  }
}

// Singleton instance
export const memoryCache = new MemoryCache();

// Cache key generators
export const cacheKeys = {
  universities: (filters?: string) => `universities:${filters || 'all'}`,
  scholarships: (filters?: string) => `scholarships:${filters || 'all'}`,
  courses: (id?: string) => `courses:${id || 'all'}`,
  profile: (userId: string) => `profile:${userId}`,
  mockTests: (type?: string) => `mockTests:${type || 'all'}`,
};

// Cache TTL constants (in milliseconds)
export const cacheTTL = {
  short: 60000,      // 1 minute
  medium: 300000,    // 5 minutes
  long: 900000,      // 15 minutes
  veryLong: 3600000, // 1 hour
};
