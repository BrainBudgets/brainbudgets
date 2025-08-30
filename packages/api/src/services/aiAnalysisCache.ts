import { PrismaClient } from '@mental-health/database';
import { analyzeEvent, EventAnalysis } from './openai';

export class AIAnalysisCacheService {
  constructor(private prisma: PrismaClient) {}

  /**
   * Gets cached analysis or creates new one if not found
   * This is the main entry point for AI analysis with caching
   */
  async getOrCreateAnalysis(description: string, userContext?: any): Promise<EventAnalysis> {
    const cacheKey = this.generateCacheKey(description);
    
    // Try to find cached analysis
    const cached = await this.getCachedAnalysis(cacheKey);
    if (cached) {
      console.log('🎯 Using cached AI analysis for:', description.substring(0, 50) + '...');
      return cached;
    }

    // No cache found, analyze with AI
    console.log('🔍 No cache found, analyzing with AI:', description.substring(0, 50) + '...');
    const analysis = await analyzeEvent(description, userContext);
    
    // Cache the result for future use
    await this.cacheAnalysis(cacheKey, analysis);
    
    return analysis;
  }

  /**
   * Generates a normalized cache key from event description
   * This handles variations in wording, punctuation, and case
   */
  private generateCacheKey(description: string): string {
    // Normalize the description for consistent caching
    return description
      .toLowerCase()
      .trim()
      // Remove extra whitespace
      .replace(/\s+/g, ' ')
      // Remove common punctuation that doesn't affect meaning
      .replace(/[.,!?;:'"]/g, '')
      // Remove common filler words that don't affect analysis
      .replace(/\b(i|me|my|the|a|an|and|or|but|so|today|yesterday)\b/g, '')
      // Clean up extra spaces
      .replace(/\s+/g, ' ')
      .trim()
      // Limit length to prevent extremely long keys
      .substring(0, 200);
  }

  /**
   * Retrieves cached analysis if available and recent enough
   */
  private async getCachedAnalysis(cacheKey: string): Promise<EventAnalysis | null> {
    try {
      const cached = await this.prisma.aIAnalysisCache.findUnique({
        where: { cacheKey }
      });

      if (!cached) {
        return null;
      }

      // Check if cache is still valid (not too old)
      const maxAge = 30 * 24 * 60 * 60 * 1000; // 30 days
      if (Date.now() - cached.createdAt.getTime() > maxAge) {
        console.log('🕒 Cache entry expired, will re-analyze');
        // Optionally delete expired cache entries
        await this.prisma.aIAnalysisCache.delete({
          where: { id: cached.id }
        });
        return null;
      }

      // Update hit count and last used timestamp
      await this.prisma.aIAnalysisCache.update({
        where: { id: cached.id },
        data: {
          hitCount: { increment: 1 },
          lastUsed: new Date()
        }
      });

      // Return the cached analysis
      return cached.analysis as unknown as EventAnalysis;
    } catch (error) {
      console.error('Error retrieving cached analysis:', error);
      return null; // Fallback to fresh analysis
    }
  }

  /**
   * Stores analysis result in cache
   */
  private async cacheAnalysis(cacheKey: string, analysis: EventAnalysis): Promise<void> {
    try {
      await this.prisma.aIAnalysisCache.create({
        data: {
          cacheKey,
          analysis: analysis as any,
          confidence: analysis.confidence,
          version: 1, // Current AI analysis version
        }
      });
      console.log('💾 Analysis cached successfully');
    } catch (error) {
      // Don't fail the whole operation if caching fails
      console.error('Warning: Failed to cache analysis:', error);
    }
  }

  /**
   * Cache maintenance - cleans up old or low-usage entries
   */
  async cleanupCache(): Promise<void> {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    
    try {
      // Delete entries older than 30 days with low hit counts
      const deleted = await this.prisma.aIAnalysisCache.deleteMany({
        where: {
          OR: [
            { createdAt: { lt: thirtyDaysAgo }, hitCount: { lte: 2 } },
            { lastUsed: { lt: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) } } // 90 days unused
          ]
        }
      });
      
      if (deleted.count > 0) {
        console.log(`🧹 Cleaned up ${deleted.count} old cache entries`);
      }
    } catch (error) {
      console.error('Error during cache cleanup:', error);
    }
  }

  /**
   * Get cache statistics for monitoring
   */
  async getCacheStats(): Promise<{
    totalEntries: number;
    totalHits: number;
    avgHitCount: number;
    oldestEntry: Date | null;
    newestEntry: Date | null;
  }> {
    const stats = await this.prisma.aIAnalysisCache.aggregate({
      _count: { id: true },
      _sum: { hitCount: true },
      _avg: { hitCount: true },
      _min: { createdAt: true },
      _max: { createdAt: true }
    });

    return {
      totalEntries: stats._count.id || 0,
      totalHits: stats._sum.hitCount || 0,
      avgHitCount: stats._avg.hitCount || 0,
      oldestEntry: stats._min.createdAt,
      newestEntry: stats._max.createdAt
    };
  }
}

// Export singleton instance
export const aiAnalysisCacheService = new AIAnalysisCacheService(new PrismaClient());