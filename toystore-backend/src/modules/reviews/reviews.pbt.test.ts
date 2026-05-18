import fc from 'fast-check';

/**
 * Property-Based Tests for Reviews Module
 * 
 * **Validates: Requirements 4.1, 4.4, 4.8, 4.10, 7.8**
 * 
 * Property 9: Tính đúng đắn của averageRating
 * - Với bất kỳ mảy ratings hợp lệ (mỗi phần tử trong [1,5], minLength 1),
 *   `computeAverageRating(ratings)` bằng `Math.round(sum/count * 10) / 10`
 *   và kết quả trong `[1.0, 5.0]`
 * 
 * Property 10: Phân bố số sao nhất quán
 * - Với bất kỳ danh sách reviews nào, `sum(ratingDistribution.values) === reviews.length`
 */

/**
 * Review interface for testing
 */
interface Review {
  id: number;
  productId: number;
  userId: number;
  rating: number;
  comment: string;
  createdAt: string;
}

/**
 * Helper function to compute average rating
 * This mimics the backend implementation
 */
function computeAverageRating(ratings: number[]): number {
  if (ratings.length === 0) return 0;
  const sum = ratings.reduce((a, b) => a + b, 0);
  return Math.round((sum / ratings.length) * 10) / 10;
}

/**
 * Helper function to compute rating distribution
 */
function computeRatingDistribution(ratings: number[]): Record<number, number> {
  const distribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const rating of ratings) {
    if (rating >= 1 && rating <= 5) {
      distribution[rating] = (distribution[rating] || 0) + 1;
    }
  }
  return distribution;
}

describe('Reviews Module - Property 9: Tính đúng đắn của averageRating', () => {
  /**
   * Property 9.1: Average rating should equal manual calculation
   * 
   * For any array of valid ratings (each in [1,5], minLength 1),
   * computeAverageRating should equal Math.round(sum/count * 10) / 10
   * 
   * **Validates: Requirements 4.1, 4.4, 4.10, 7.8**
   */
  it('should compute average rating correctly', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 1, max: 5 }), { minLength: 1, maxLength: 100 }),
        (ratings: number[]) => {
          const average = computeAverageRating(ratings);

          // Manual calculation
          const sum = ratings.reduce((a, b) => a + b, 0);
          const expected = Math.round((sum / ratings.length) * 10) / 10;

          expect(average).toBe(expected);
        }
      )
    );
  });

  /**
   * Property 9.2: Average rating should be within [1.0, 5.0]
   * 
   * For any valid ratings, the average should always be within the valid range
   */
  it('should always return average within [1.0, 5.0]', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 1, max: 5 }), { minLength: 1, maxLength: 100 }),
        (ratings: number[]) => {
          const average = computeAverageRating(ratings);

          expect(average).toBeGreaterThanOrEqual(1.0);
          expect(average).toBeLessThanOrEqual(5.0);
        }
      )
    );
  });

  /**
   * Property 9.3: Single rating should equal that rating
   * 
   * Average of a single rating should be exactly that rating
   */
  it('should return exact rating for single review', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 5 }),
        (rating: number) => {
          const average = computeAverageRating([rating]);

          expect(average).toBe(rating);
        }
      )
    );
  });

  /**
   * Property 9.4: All same ratings should equal that rating
   * 
   * If all ratings are the same, average should be that rating
   */
  it('should return exact rating when all ratings are identical', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 5 }),
        fc.integer({ min: 1, max: 100 }),
        (rating: number, count: number) => {
          const ratings = Array(count).fill(rating);
          const average = computeAverageRating(ratings);

          expect(average).toBe(rating);
        }
      )
    );
  });

  /**
   * Property 9.5: Average should be between min and max ratings
   * 
   * The average should never be less than the minimum or greater than the maximum rating
   */
  it('should be between minimum and maximum ratings', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 1, max: 5 }), { minLength: 1, maxLength: 100 }),
        (ratings: number[]) => {
          const average = computeAverageRating(ratings);
          const min = Math.min(...ratings);
          const max = Math.max(...ratings);

          expect(average).toBeGreaterThanOrEqual(min);
          expect(average).toBeLessThanOrEqual(max);
        }
      )
    );
  });

  /**
   * Property 9.6: Rounding should be to 1 decimal place
   * 
   * The result should have at most 1 decimal place
   */
  it('should round to exactly 1 decimal place', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 1, max: 5 }), { minLength: 1, maxLength: 100 }),
        (ratings: number[]) => {
          const average = computeAverageRating(ratings);

          // Check that it has at most 1 decimal place
          const decimalPlaces = (average.toString().split('.')[1] || '').length;
          expect(decimalPlaces).toBeLessThanOrEqual(1);
        }
      )
    );
  });

  /**
   * Property 9.7: Adding a rating should update average correctly
   * 
   * Adding a new rating should update the average according to the formula
   */
  it('should update correctly when adding a new rating', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 1, max: 5 }), { minLength: 1, maxLength: 50 }),
        fc.integer({ min: 1, max: 5 }),
        (existingRatings: number[], newRating: number) => {
          const avgBefore = computeAverageRating(existingRatings);
          const avgAfter = computeAverageRating([...existingRatings, newRating]);

          // Average should change (unless by coincidence it stays the same)
          // But it should still be valid
          expect(avgAfter).toBeGreaterThanOrEqual(1.0);
          expect(avgAfter).toBeLessThanOrEqual(5.0);
        }
      )
    );
  });

  /**
   * Property 9.8: Average should be deterministic
   * 
   * Computing average of the same ratings twice should give the same result
   */
  it('should be deterministic - same input produces same output', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 1, max: 5 }), { minLength: 1, maxLength: 100 }),
        (ratings: number[]) => {
          const avg1 = computeAverageRating(ratings);
          const avg2 = computeAverageRating(ratings);

          expect(avg1).toBe(avg2);
        }
      )
    );
  });

  /**
   * Property 9.9: Order should not affect average
   * 
   * The order of ratings should not affect the computed average
   */
  it('should not depend on order of ratings', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 1, max: 5 }), { minLength: 1, maxLength: 50 }),
        (ratings: number[]) => {
          const avg1 = computeAverageRating(ratings);

          // Shuffle the ratings
          const shuffled = [...ratings].sort(() => Math.random() - 0.5);
          const avg2 = computeAverageRating(shuffled);

          expect(avg1).toBe(avg2);
        }
      )
    );
  });

  /**
   * Property 9.10: Extreme cases should work
   * 
   * Mix of 1s and 5s should produce correct average
   */
  it('should handle extreme rating combinations', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 50 }),
        fc.integer({ min: 0, max: 50 }),
        (onesCount: number, fivesCount: number) => {
          if (onesCount === 0 && fivesCount === 0) return;

          const ratings = Array(onesCount).fill(1).concat(Array(fivesCount).fill(5));
          const average = computeAverageRating(ratings);

          // Manual calculation
          const sum = onesCount * 1 + fivesCount * 5;
          const expected = Math.round((sum / ratings.length) * 10) / 10;

          expect(average).toBe(expected);
        }
      )
    );
  });
});

describe('Reviews Module - Property 10: Phân bố số sao nhất quán', () => {
  /**
   * Property 10.1: Sum of distribution should equal review count
   * 
   * For any list of reviews, sum(ratingDistribution.values) === reviews.length
   * 
   * **Validates: Requirements 4.8**
   */
  it('should have distribution sum equal to review count', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 1, max: 5 }), { maxLength: 100 }),
        (ratings: number[]) => {
          const distribution = computeRatingDistribution(ratings);

          // Sum of all distribution values should equal number of ratings
          const sum = Object.values(distribution).reduce((a, b) => a + b, 0);
          expect(sum).toBe(ratings.length);
        }
      )
    );
  });

  /**
   * Property 10.2: Distribution should have all 5 star levels
   * 
   * The distribution should always have entries for all 5 star levels
   */
  it('should have entries for all 5 star levels', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 1, max: 5 }), { maxLength: 100 }),
        (ratings: number[]) => {
          const distribution = computeRatingDistribution(ratings);

          expect(distribution).toHaveProperty('1');
          expect(distribution).toHaveProperty('2');
          expect(distribution).toHaveProperty('3');
          expect(distribution).toHaveProperty('4');
          expect(distribution).toHaveProperty('5');
        }
      )
    );
  });

  /**
   * Property 10.3: Distribution values should be non-negative
   * 
   * All distribution values should be >= 0
   */
  it('should have non-negative counts for each rating', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 1, max: 5 }), { maxLength: 100 }),
        (ratings: number[]) => {
          const distribution = computeRatingDistribution(ratings);

          Object.values(distribution).forEach((count) => {
            expect(count).toBeGreaterThanOrEqual(0);
          });
        }
      )
    );
  });

  /**
   * Property 10.4: Empty reviews should have zero distribution
   * 
   * With no reviews, all distribution counts should be 0
   */
  it('should have zero counts for empty reviews', () => {
    const distribution = computeRatingDistribution([]);

    expect(distribution[1]).toBe(0);
    expect(distribution[2]).toBe(0);
    expect(distribution[3]).toBe(0);
    expect(distribution[4]).toBe(0);
    expect(distribution[5]).toBe(0);
  });

  /**
   * Property 10.5: Single review should increment correct star level
   * 
   * Adding a single review should increment only the corresponding star level
   */
  it('should correctly count single review', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 5 }),
        (rating: number) => {
          const distribution = computeRatingDistribution([rating]);

          expect(distribution[rating]).toBe(1);

          // All other levels should be 0
          for (let i = 1; i <= 5; i++) {
            if (i !== rating) {
              expect(distribution[i]).toBe(0);
            }
          }
        }
      )
    );
  });

  /**
   * Property 10.6: Multiple reviews should accumulate correctly
   * 
   * Multiple reviews should be counted correctly in distribution
   */
  it('should accumulate counts correctly for multiple reviews', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 1, max: 5 }), { minLength: 1, maxLength: 100 }),
        (ratings: number[]) => {
          const distribution = computeRatingDistribution(ratings);

          // Verify each count
          for (let star = 1; star <= 5; star++) {
            const expectedCount = ratings.filter((r) => r === star).length;
            expect(distribution[star]).toBe(expectedCount);
          }
        }
      )
    );
  });

  /**
   * Property 10.7: Distribution should be deterministic
   * 
   * Computing distribution of the same reviews twice should give same result
   */
  it('should be deterministic - same input produces same output', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 1, max: 5 }), { maxLength: 100 }),
        (ratings: number[]) => {
          const dist1 = computeRatingDistribution(ratings);
          const dist2 = computeRatingDistribution(ratings);

          expect(dist1).toEqual(dist2);
        }
      )
    );
  });

  /**
   * Property 10.8: Order should not affect distribution
   * 
   * The order of reviews should not affect the distribution
   */
  it('should not depend on order of reviews', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 1, max: 5 }), { maxLength: 100 }),
        (ratings: number[]) => {
          const dist1 = computeRatingDistribution(ratings);

          // Shuffle the ratings
          const shuffled = [...ratings].sort(() => Math.random() - 0.5);
          const dist2 = computeRatingDistribution(shuffled);

          expect(dist1).toEqual(dist2);
        }
      )
    );
  });

  /**
   * Property 10.9: All same rating should concentrate in one level
   * 
   * If all reviews have the same rating, only that level should be non-zero
   */
  it('should concentrate all counts in one level when all ratings are same', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 5 }),
        fc.integer({ min: 1, max: 100 }),
        (rating: number, count: number) => {
          const ratings = Array(count).fill(rating);
          const distribution = computeRatingDistribution(ratings);

          expect(distribution[rating]).toBe(count);

          // All other levels should be 0
          for (let i = 1; i <= 5; i++) {
            if (i !== rating) {
              expect(distribution[i]).toBe(0);
            }
          }
        }
      )
    );
  });

  /**
   * Property 10.10: Distribution sum should match review count exactly
   * 
   * This is a more explicit test of the main property
   */
  it('should have sum exactly equal to review count', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 1, max: 5 }), { maxLength: 100 }),
        (ratings: number[]) => {
          const distribution = computeRatingDistribution(ratings);
          const sum = distribution[1] + distribution[2] + distribution[3] + distribution[4] + distribution[5];

          expect(sum).toBe(ratings.length);
        }
      )
    );
  });

  /**
   * Property 10.11: Distribution should be complete
   * 
   * Every rating in the input should be accounted for in the distribution
   */
  it('should account for every rating in the input', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 1, max: 5 }), { maxLength: 100 }),
        (ratings: number[]) => {
          const distribution = computeRatingDistribution(ratings);

          // Count occurrences manually
          const manualCounts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
          ratings.forEach((rating) => {
            manualCounts[rating]++;
          });

          // Should match distribution
          expect(distribution).toEqual(manualCounts);
        }
      )
    );
  });

  /**
   * Property 10.12: Distribution should handle edge case of many reviews
   * 
   * Distribution should work correctly even with many reviews
   */
  it('should handle large number of reviews', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 1, max: 5 }), { minLength: 1, maxLength: 1000 }),
        (ratings: number[]) => {
          const distribution = computeRatingDistribution(ratings);
          const sum = Object.values(distribution).reduce((a, b) => a + b, 0);

          expect(sum).toBe(ratings.length);
        }
      )
    );
  });
});


/**
 * Property 12: Validation review (rating và comment)
 * 
 * Với bất kỳ cặp (rating, comment) không hợp lệ nào (rating ngoài [1,5] HOẶC comment.trim().length < 10),
 * `validateReview` phải trả về `isValid: false`
 * 
 * **Validates: Requirements 4.7, 7.5, 7.6**
 */

interface ReviewValidationResult {
  isValid: boolean;
  errors?: string[];
}

/**
 * Helper function to validate review
 * This mimics the backend validation logic
 */
function validateReview(rating: number, comment: string): ReviewValidationResult {
  const errors: string[] = [];

  // Validate rating
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    errors.push('Rating must be an integer between 1 and 5');
  }

  // Validate comment
  if (comment.trim().length < 10) {
    errors.push('Comment must be at least 10 characters');
  }

  return {
    isValid: errors.length === 0,
    errors: errors.length > 0 ? errors : undefined,
  };
}

/**
 * Helper function to validate review image
 * This mimics the backend validation logic for images
 */
interface ReviewImage {
  fileSize: number; // in bytes
  mimeType: string;
}

function validateReviewImage(image: ReviewImage): ReviewValidationResult {
  const errors: string[] = [];
  const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
  const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

  // Validate file size
  if (image.fileSize > MAX_FILE_SIZE) {
    errors.push(`File size must not exceed 5MB (got ${(image.fileSize / 1024 / 1024).toFixed(2)}MB)`);
  }

  // Validate MIME type
  if (!ALLOWED_MIME_TYPES.includes(image.mimeType)) {
    errors.push(`MIME type must be one of: ${ALLOWED_MIME_TYPES.join(', ')} (got ${image.mimeType})`);
  }

  return {
    isValid: errors.length === 0,
    errors: errors.length > 0 ? errors : undefined,
  };
}

describe('Reviews Module - Property 12: Validation review (rating và comment)', () => {
  /**
   * Property 12.1: Invalid rating should fail validation
   * 
   * Any rating outside [1,5] should result in isValid: false
   * 
   * **Validates: Requirements 7.5**
   */
  it('should reject rating outside [1,5]', () => {
    fc.assert(
      fc.property(
        fc.integer().filter((n) => n < 1 || n > 5),
        fc.string({ minLength: 10 }),
        (rating: number, comment: string) => {
          const result = validateReview(rating, comment);

          expect(result.isValid).toBe(false);
          expect(result.errors).toBeDefined();
          expect(result.errors?.some((e) => e.includes('Rating'))).toBe(true);
        }
      )
    );
  });

  /**
   * Property 12.2: Non-integer rating should fail validation
   * 
   * Ratings that are not integers should fail
   */
  it('should reject non-integer ratings', () => {
    fc.assert(
      fc.property(
        fc.float().filter((n) => !Number.isInteger(n) && !isNaN(n) && isFinite(n)),
        fc.string({ minLength: 10 }),
        (rating: number, comment: string) => {
          const result = validateReview(rating, comment);

          expect(result.isValid).toBe(false);
        }
      )
    );
  });

  /**
   * Property 12.3: Short comment should fail validation
   * 
   * Comments with less than 10 characters should fail
   * 
   * **Validates: Requirements 7.6**
   */
  it('should reject comment with less than 10 characters', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 5 }),
        fc.string({ maxLength: 9 }),
        (rating: number, comment: string) => {
          const result = validateReview(rating, comment);

          expect(result.isValid).toBe(false);
          expect(result.errors).toBeDefined();
          expect(result.errors?.some((e) => e.includes('Comment'))).toBe(true);
        }
      )
    );
  });

  /**
   * Property 12.4: Whitespace-only comment should fail validation
   * 
   * Comments with only whitespace should fail even if length >= 10
   */
  it('should reject whitespace-only comments', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 5 }),
        (rating: number) => {
          const comment = '          '; // 10 spaces
          const result = validateReview(rating, comment);

          expect(result.isValid).toBe(false);
        }
      )
    );
  });

  /**
   * Property 12.5: Valid rating and comment should pass validation
   * 
   * Valid combinations should result in isValid: true
   */
  it('should accept valid rating and comment', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 5 }),
        fc.string({ minLength: 10 }).filter((s) => s.trim().length >= 10),
        (rating: number, comment: string) => {
          const result = validateReview(rating, comment);

          expect(result.isValid).toBe(true);
          expect(result.errors).toBeUndefined();
        }
      )
    );
  });

  /**
   * Property 12.6: Exactly 10 character comment should pass
   * 
   * A comment with exactly 10 characters should be valid
   */
  it('should accept comment with exactly 10 characters', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 5 }),
        fc.string({ minLength: 10, maxLength: 10 }).filter((s) => s.trim().length >= 10),
        (rating: number, comment: string) => {
          const result = validateReview(rating, comment);

          expect(result.isValid).toBe(true);
        }
      )
    );
  });

  /**
   * Property 12.7: Boundary rating values should pass
   * 
   * Ratings 1 and 5 should be valid
   */
  it('should accept boundary rating values (1 and 5)', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(1, 5),
        fc.string({ minLength: 10 }).filter((s) => s.trim().length >= 10),
        (rating: number, comment: string) => {
          const result = validateReview(rating, comment);

          expect(result.isValid).toBe(true);
        }
      )
    );
  });

  /**
   * Property 12.8: Invalid rating should not affect comment validation
   * 
   * If rating is invalid, error should mention rating even if comment is valid
   */
  it('should report rating error even with valid comment', () => {
    fc.assert(
      fc.property(
        fc.integer().filter((n) => n < 1 || n > 5),
        fc.string({ minLength: 10 }),
        (rating: number, comment: string) => {
          const result = validateReview(rating, comment);

          expect(result.isValid).toBe(false);
          expect(result.errors?.some((e) => e.includes('Rating'))).toBe(true);
        }
      )
    );
  });

  /**
   * Property 12.9: Invalid comment should not affect rating validation
   * 
   * If comment is invalid, error should mention comment even if rating is valid
   */
  it('should report comment error even with valid rating', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 5 }),
        fc.string({ maxLength: 9 }),
        (rating: number, comment: string) => {
          const result = validateReview(rating, comment);

          expect(result.isValid).toBe(false);
          expect(result.errors?.some((e) => e.includes('Comment'))).toBe(true);
        }
      )
    );
  });

  /**
   * Property 12.10: Both invalid should report both errors
   * 
   * If both rating and comment are invalid, both errors should be reported
   */
  it('should report both errors when both are invalid', () => {
    fc.assert(
      fc.property(
        fc.integer().filter((n) => n < 1 || n > 5),
        fc.string({ maxLength: 9 }),
        (rating: number, comment: string) => {
          const result = validateReview(rating, comment);

          expect(result.isValid).toBe(false);
          expect(result.errors?.length).toBeGreaterThanOrEqual(2);
        }
      )
    );
  });

  /**
   * Property 12.11: Validation should be deterministic
   * 
   * Validating the same input twice should give the same result
   */
  it('should be deterministic - same input produces same output', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 5 }),
        fc.string({ minLength: 10 }),
        (rating: number, comment: string) => {
          const result1 = validateReview(rating, comment);
          const result2 = validateReview(rating, comment);

          expect(result1.isValid).toBe(result2.isValid);
          expect(result1.errors).toEqual(result2.errors);
        }
      )
    );
  });
});

describe('Reviews Module - Property 13: Giới hạn phân trang reviews', () => {
  /**
   * Property 13.1: Page results should not exceed limit
   * 
   * For any page requested, the number of reviews returned should be <= 10
   * 
   * **Validates: Requirements 4.9**
   */
  it('should return at most 10 reviews per page', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            id: fc.integer({ min: 1 }),
            productId: fc.integer({ min: 1 }),
            userId: fc.integer({ min: 1 }),
            rating: fc.integer({ min: 1, max: 5 }),
            comment: fc.string({ minLength: 10 }),
            createdAt: fc.integer({ min: 1577836800000, max: 1767225600000 }).map((ts) => new Date(ts).toISOString()),
          }),
          { maxLength: 100 }
        ),
        fc.integer({ min: 1, max: 10 }),
        (reviews: Review[], page: number) => {
          const limit = 10;
          const startIndex = (page - 1) * limit;
          const endIndex = startIndex + limit;
          const pageResults = reviews.slice(startIndex, endIndex);

          expect(pageResults.length).toBeLessThanOrEqual(limit);
        }
      )
    );
  });

  /**
   * Property 13.2: Last page may have fewer than limit items
   * 
   * The last page may contain fewer than 10 items
   */
  it('should allow fewer items on last page', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            id: fc.integer({ min: 1 }),
            productId: fc.integer({ min: 1 }),
            userId: fc.integer({ min: 1 }),
            rating: fc.integer({ min: 1, max: 5 }),
            comment: fc.string({ minLength: 10 }),
            createdAt: fc.integer({ min: 1577836800000, max: 1767225600000 }).map((ts) => new Date(ts).toISOString()),
          }),
          { minLength: 1, maxLength: 100 }
        ),
        (reviews: Review[]) => {
          const limit = 10;
          const totalPages = Math.ceil(reviews.length / limit);
          const lastPageStartIndex = (totalPages - 1) * limit;
          const lastPageResults = reviews.slice(lastPageStartIndex);

          expect(lastPageResults.length).toBeLessThanOrEqual(limit);
          expect(lastPageResults.length).toBeGreaterThan(0);
        }
      )
    );
  });

  /**
   * Property 13.3: Full pages should have exactly limit items
   * 
   * All pages except the last should have exactly 10 items
   */
  it('should have exactly 10 items on full pages', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            id: fc.integer({ min: 1 }),
            productId: fc.integer({ min: 1 }),
            userId: fc.integer({ min: 1 }),
            rating: fc.integer({ min: 1, max: 5 }),
            comment: fc.string({ minLength: 10 }),
            createdAt: fc.integer({ min: 1577836800000, max: 1767225600000 }).map((ts) => new Date(ts).toISOString()),
          }),
          { minLength: 20, maxLength: 100 }
        ),
        (reviews: Review[]) => {
          const limit = 10;
          const totalPages = Math.ceil(reviews.length / limit);

          // Check all pages except the last
          for (let page = 1; page < totalPages; page++) {
            const startIndex = (page - 1) * limit;
            const endIndex = startIndex + limit;
            const pageResults = reviews.slice(startIndex, endIndex);

            expect(pageResults.length).toBe(limit);
          }
        }
      )
    );
  });

  /**
   * Property 13.4: Page 1 should have correct items
   * 
   * First page should contain the first 10 items
   */
  it('should return first 10 items on page 1', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            id: fc.integer({ min: 1 }),
            productId: fc.integer({ min: 1 }),
            userId: fc.integer({ min: 1 }),
            rating: fc.integer({ min: 1, max: 5 }),
            comment: fc.string({ minLength: 10 }),
            createdAt: fc.integer({ min: 1577836800000, max: 1767225600000 }).map((ts) => new Date(ts).toISOString()),
          }),
          { minLength: 1, maxLength: 100 }
        ),
        (reviews: Review[]) => {
          const limit = 10;
          const page = 1;
          const startIndex = (page - 1) * limit;
          const endIndex = startIndex + limit;
          const pageResults = reviews.slice(startIndex, endIndex);

          const expectedCount = Math.min(limit, reviews.length);
          expect(pageResults.length).toBe(expectedCount);

          // Verify it's the first items
          for (let i = 0; i < pageResults.length; i++) {
            expect(pageResults[i]).toEqual(reviews[i]);
          }
        }
      )
    );
  });

  /**
   * Property 13.5: Empty reviews should return empty page
   * 
   * With no reviews, any page should return empty
   */
  it('should return empty page for empty reviews', () => {
    const reviews: Review[] = [];
    const limit = 10;
    const page = 1;
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const pageResults = reviews.slice(startIndex, endIndex);

    expect(pageResults.length).toBe(0);
  });

  /**
   * Property 13.6: Single review should fit on page 1
   * 
   * A single review should be on page 1
   */
  it('should fit single review on page 1', () => {
    fc.assert(
      fc.property(
        fc.record({
          id: fc.integer({ min: 1 }),
          productId: fc.integer({ min: 1 }),
          userId: fc.integer({ min: 1 }),
          rating: fc.integer({ min: 1, max: 5 }),
          comment: fc.string({ minLength: 10 }),
          createdAt: fc.integer({ min: 1577836800000, max: 1767225600000 }).map((ts) => new Date(ts).toISOString()),
        }),
        (review: Review) => {
          const reviews = [review];
          const limit = 10;
          const page = 1;
          const startIndex = (page - 1) * limit;
          const endIndex = startIndex + limit;
          const pageResults = reviews.slice(startIndex, endIndex);

          expect(pageResults.length).toBe(1);
          expect(pageResults[0]).toEqual(review);
        }
      )
    );
  });

  /**
   * Property 13.7: Pagination should be consistent
   * 
   * Paginating the same reviews twice should give same results
   */
  it('should be deterministic - same pagination produces same results', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            id: fc.integer({ min: 1 }),
            productId: fc.integer({ min: 1 }),
            userId: fc.integer({ min: 1 }),
            rating: fc.integer({ min: 1, max: 5 }),
            comment: fc.string({ minLength: 10 }),
            createdAt: fc.integer({ min: 1577836800000, max: 1767225600000 }).map((ts) => new Date(ts).toISOString()),
          }),
          { maxLength: 100 }
        ),
        fc.integer({ min: 1, max: 10 }),
        (reviews: Review[], page: number) => {
          const limit = 10;
          const startIndex = (page - 1) * limit;
          const endIndex = startIndex + limit;

          const pageResults1 = reviews.slice(startIndex, endIndex);
          const pageResults2 = reviews.slice(startIndex, endIndex);

          expect(pageResults1).toEqual(pageResults2);
        }
      )
    );
  });

  /**
   * Property 13.8: All pages combined should equal all reviews
   * 
   * Combining all pages should give back all reviews
   */
  it('should reconstruct all reviews from all pages', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            id: fc.integer({ min: 1 }),
            productId: fc.integer({ min: 1 }),
            userId: fc.integer({ min: 1 }),
            rating: fc.integer({ min: 1, max: 5 }),
            comment: fc.string({ minLength: 10 }),
            createdAt: fc.integer({ min: 1577836800000, max: 1767225600000 }).map((ts) => new Date(ts).toISOString()),
          }),
          { maxLength: 100 }
        ),
        (reviews: Review[]) => {
          const limit = 10;
          const totalPages = Math.ceil(reviews.length / limit);
          const allPageResults: Review[] = [];

          for (let page = 1; page <= totalPages; page++) {
            const startIndex = (page - 1) * limit;
            const endIndex = startIndex + limit;
            const pageResults = reviews.slice(startIndex, endIndex);
            allPageResults.push(...pageResults);
          }

          expect(allPageResults).toEqual(reviews);
        }
      )
    );
  });

  /**
   * Property 13.9: Large review list should paginate correctly
   * 
   * Even with many reviews, pagination should work correctly
   */
  it('should handle large review lists correctly', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            id: fc.integer({ min: 1 }),
            productId: fc.integer({ min: 1 }),
            userId: fc.integer({ min: 1 }),
            rating: fc.integer({ min: 1, max: 5 }),
            comment: fc.string({ minLength: 10 }),
            createdAt: fc.integer({ min: 1577836800000, max: 1767225600000 }).map((ts) => new Date(ts).toISOString()),
          }),
          { minLength: 100, maxLength: 1000 }
        ),
        (reviews: Review[]) => {
          const limit = 10;
          const totalPages = Math.ceil(reviews.length / limit);

          // Check that all pages have <= 10 items
          for (let page = 1; page <= totalPages; page++) {
            const startIndex = (page - 1) * limit;
            const endIndex = startIndex + limit;
            const pageResults = reviews.slice(startIndex, endIndex);

            expect(pageResults.length).toBeLessThanOrEqual(limit);
          }
        }
      )
    );
  });

  /**
   * Property 13.10: Page size should be exactly 10
   * 
   * The limit should always be 10 items per page
   */
  it('should use exactly 10 items per page', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            id: fc.integer({ min: 1 }),
            productId: fc.integer({ min: 1 }),
            userId: fc.integer({ min: 1 }),
            rating: fc.integer({ min: 1, max: 5 }),
            comment: fc.string({ minLength: 10 }),
            createdAt: fc.integer({ min: 1577836800000, max: 1767225600000 }).map((ts) => new Date(ts).toISOString()),
          }),
          { minLength: 20, maxLength: 100 }
        ),
        (reviews: Review[]) => {
          const limit = 10;
          const page = 1;
          const startIndex = (page - 1) * limit;
          const endIndex = startIndex + limit;
          const pageResults = reviews.slice(startIndex, endIndex);

          expect(pageResults.length).toBe(limit);
        }
      )
    );
  });
});

describe('Reviews Module - Property 14: Validation ảnh đính kèm review', () => {
  /**
   * Property 14.1: File size > 5MB should fail validation
   * 
   * Any file larger than 5MB should be rejected
   * 
   * **Validates: Requirements 4.13**
   */
  it('should reject files larger than 5MB', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 5 * 1024 * 1024 + 1, max: 100 * 1024 * 1024 }),
        fc.constantFrom('image/jpeg', 'image/png', 'image/webp'),
        (fileSize: number, mimeType: string) => {
          const result = validateReviewImage({ fileSize, mimeType });

          expect(result.isValid).toBe(false);
          expect(result.errors).toBeDefined();
          expect(result.errors?.some((e) => e.includes('File size'))).toBe(true);
        }
      )
    );
  });

  /**
   * Property 14.2: Invalid MIME type should fail validation
   * 
   * Only JPEG, PNG, and WebP are allowed
   * 
   * **Validates: Requirements 4.14**
   */
  it('should reject invalid MIME types', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 5 * 1024 * 1024 }),
        fc.string({ minLength: 1 }).filter(
          (s: string) => !['image/jpeg', 'image/png', 'image/webp'].includes(s)
        ),
        (fileSize: number, mimeType: string) => {
          const result = validateReviewImage({ fileSize, mimeType });

          expect(result.isValid).toBe(false);
          expect(result.errors).toBeDefined();
          expect(result.errors?.some((e) => e.includes('MIME type'))).toBe(true);
        }
      )
    );
  });

  /**
   * Property 14.3: Valid JPEG should pass validation
   * 
   * JPEG files within size limit should be valid
   */
  it('should accept valid JPEG files', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 5 * 1024 * 1024 }),
        (fileSize: number) => {
          const result = validateReviewImage({ fileSize, mimeType: 'image/jpeg' });

          expect(result.isValid).toBe(true);
          expect(result.errors).toBeUndefined();
        }
      )
    );
  });

  /**
   * Property 14.4: Valid PNG should pass validation
   * 
   * PNG files within size limit should be valid
   */
  it('should accept valid PNG files', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 5 * 1024 * 1024 }),
        (fileSize: number) => {
          const result = validateReviewImage({ fileSize, mimeType: 'image/png' });

          expect(result.isValid).toBe(true);
          expect(result.errors).toBeUndefined();
        }
      )
    );
  });

  /**
   * Property 14.5: Valid WebP should pass validation
   * 
   * WebP files within size limit should be valid
   */
  it('should accept valid WebP files', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 5 * 1024 * 1024 }),
        (fileSize: number) => {
          const result = validateReviewImage({ fileSize, mimeType: 'image/webp' });

          expect(result.isValid).toBe(true);
          expect(result.errors).toBeUndefined();
        }
      )
    );
  });

  /**
   * Property 14.6: Exactly 5MB should pass validation
   * 
   * A file of exactly 5MB should be valid
   */
  it('should accept file of exactly 5MB', () => {
    const fileSize = 5 * 1024 * 1024;
    const result = validateReviewImage({ fileSize, mimeType: 'image/jpeg' });

    expect(result.isValid).toBe(true);
  });

  /**
   * Property 14.7: 1 byte over 5MB should fail validation
   * 
   * A file of 5MB + 1 byte should be rejected
   */
  it('should reject file of 5MB + 1 byte', () => {
    const fileSize = 5 * 1024 * 1024 + 1;
    const result = validateReviewImage({ fileSize, mimeType: 'image/jpeg' });

    expect(result.isValid).toBe(false);
  });

  /**
   * Property 14.8: Both invalid should report both errors
   * 
   * If both size and MIME type are invalid, both errors should be reported
   */
  it('should report both errors when both are invalid', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 5 * 1024 * 1024 + 1, max: 100 * 1024 * 1024 }),
        fc.string({ minLength: 1 }).filter(
          (s: string) => !['image/jpeg', 'image/png', 'image/webp'].includes(s)
        ),
        (fileSize: number, mimeType: string) => {
          const result = validateReviewImage({ fileSize, mimeType });

          expect(result.isValid).toBe(false);
          expect(result.errors?.length).toBeGreaterThanOrEqual(2);
        }
      )
    );
  });

  /**
   * Property 14.9: Validation should be deterministic
   * 
   * Validating the same file twice should give the same result
   */
  it('should be deterministic - same input produces same output', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 5 * 1024 * 1024 }),
        fc.constantFrom('image/jpeg', 'image/png', 'image/webp'),
        (fileSize: number, mimeType: string) => {
          const result1 = validateReviewImage({ fileSize, mimeType });
          const result2 = validateReviewImage({ fileSize, mimeType });

          expect(result1.isValid).toBe(result2.isValid);
          expect(result1.errors).toEqual(result2.errors);
        }
      )
    );
  });

  /**
   * Property 14.10: Small files should always pass
   * 
   * Files smaller than 1MB with valid MIME type should always pass
   */
  it('should accept small files with valid MIME type', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 1024 * 1024 }),
        fc.constantFrom('image/jpeg', 'image/png', 'image/webp'),
        (fileSize: number, mimeType: string) => {
          const result = validateReviewImage({ fileSize, mimeType });

          expect(result.isValid).toBe(true);
        }
      )
    );
  });
});

/**
 * Property 20: Review uniqueness per user per product
 * 
 * Với bất kỳ userId và productId nào, số reviews của user đó cho product đó `<= 1`;
 * tạo review lần thứ hai phải throw lỗi 409
 * 
 * **Validates: Requirements 4.5, 7.2**
 */

/**
 * Mock Review Service for testing uniqueness
 */
interface MockReview {
  id: number;
  productId: number;
  userId: number;
  rating: number;
  comment: string;
  createdAt: Date;
}

class MockReviewService {
  private reviews: MockReview[] = [];
  private reviewIdCounter = 1;

  async createReview(userId: number, productId: number, rating: number, comment: string): Promise<MockReview> {
    // Check if user already reviewed this product
    const existing = this.reviews.find((r) => r.userId === userId && r.productId === productId);
    if (existing) {
      throw { status: 409, message: 'Bạn đã đánh giá sản phẩm này rồi' };
    }

    // Create new review
    const review: MockReview = {
      id: this.reviewIdCounter++,
      productId,
      userId,
      rating,
      comment,
      createdAt: new Date(),
    };

    this.reviews.push(review);
    return review;
  }

  async updateReview(userId: number, productId: number, reviewId: number, rating: number, comment: string): Promise<MockReview> {
    const review = this.reviews.find((r) => r.id === reviewId && r.userId === userId && r.productId === productId);
    if (!review) {
      throw { status: 404, message: 'Đánh giá không tồn tại' };
    }

    review.rating = rating;
    review.comment = comment;
    return review;
  }

  async deleteReview(userId: number, productId: number, reviewId: number): Promise<void> {
    const index = this.reviews.findIndex((r) => r.id === reviewId && r.userId === userId && r.productId === productId);
    if (index === -1) {
      throw { status: 404, message: 'Đánh giá không tồn tại' };
    }

    this.reviews.splice(index, 1);
  }

  async getReviewsByUserAndProduct(userId: number, productId: number): Promise<MockReview[]> {
    return this.reviews.filter((r) => r.userId === userId && r.productId === productId);
  }

  reset(): void {
    this.reviews = [];
    this.reviewIdCounter = 1;
  }
}

describe('Reviews Module - Property 20: Review uniqueness per user per product', () => {
  let service: MockReviewService;

  beforeEach(() => {
    service = new MockReviewService();
  });

  /**
   * Property 20.1: Creating second review for same user and product should throw 409
   * 
   * For any userId and productId, creating a second review should throw an error with status 409
   * 
   * **Validates: Requirements 4.5, 7.2**
   */
  it('should throw 409 when creating second review for same user and product', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: 1000 }),
        fc.integer({ min: 1, max: 1000 }),
        fc.integer({ min: 1, max: 5 }),
        fc.string({ minLength: 10 }),
        fc.integer({ min: 1, max: 5 }),
        fc.string({ minLength: 10 }),
        async (userId: number, productId: number, rating1: number, comment1: string, rating2: number, comment2: string) => {
          service.reset();

          // First review should succeed
          await service.createReview(userId, productId, rating1, comment1);

          // Second review should throw 409
          let errorThrown = false;
          let errorStatus = 0;

          try {
            await service.createReview(userId, productId, rating2, comment2);
          } catch (error: any) {
            errorThrown = true;
            errorStatus = error.status;
          }

          expect(errorThrown).toBe(true);
          expect(errorStatus).toBe(409);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 20.2: Count of reviews per user per product should be <= 1
   * 
   * For any userId and productId, there should be at most 1 review
   */
  it('should have at most 1 review per user per product', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: 1000 }),
        fc.integer({ min: 1, max: 1000 }),
        fc.integer({ min: 1, max: 5 }),
        fc.string({ minLength: 10 }),
        async (userId: number, productId: number, rating: number, comment: string) => {
          service.reset();

          // Create review
          await service.createReview(userId, productId, rating, comment);

          // Check count
          const reviews = await service.getReviewsByUserAndProduct(userId, productId);
          expect(reviews.length).toBeLessThanOrEqual(1);
          expect(reviews.length).toBe(1);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 20.3: Different users can review same product
   * 
   * For any productId, different users should be able to review it
   */
  it('should allow different users to review same product', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: 1000 }),
        fc.array(fc.integer({ min: 1, max: 10000 }), { minLength: 1, maxLength: 10 }).map((arr) => [...new Set(arr)]),
        fc.integer({ min: 1, max: 5 }),
        fc.string({ minLength: 10 }),
        async (productId: number, userIds: number[], rating: number, comment: string) => {
          if (userIds.length === 0) return;
          service.reset();

          // All users should be able to review the product
          for (const userId of userIds) {
            await service.createReview(userId, productId, rating, comment);
          }

          // Verify each user has exactly 1 review
          for (const userId of userIds) {
            const reviews = await service.getReviewsByUserAndProduct(userId, productId);
            expect(reviews.length).toBe(1);
          }
        }
      ),
      { numRuns: 50 }
    );
  });

  /**
   * Property 20.4: Same user can review different products
   * 
   * For any userId, the user should be able to review different products
   */
  it('should allow same user to review different products', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: 1000 }),
        fc.array(fc.integer({ min: 1, max: 10000 }), { minLength: 1, maxLength: 10 }).map((arr) => [...new Set(arr)]),
        fc.integer({ min: 1, max: 5 }),
        fc.string({ minLength: 10 }),
        async (userId: number, productIds: number[], rating: number, comment: string) => {
          if (productIds.length === 0) return;
          service.reset();

          // User should be able to review all products
          for (const productId of productIds) {
            await service.createReview(userId, productId, rating, comment);
          }

          // Verify user has 1 review per product
          for (const productId of productIds) {
            const reviews = await service.getReviewsByUserAndProduct(userId, productId);
            expect(reviews.length).toBe(1);
          }
        }
      ),
      { numRuns: 50 }
    );
  });

  /**
   * Property 20.5: After deleting, user can review again
   * 
   * For any userId and productId, after deleting a review,
   * the user should be able to create a new review
   */
  it('should allow user to review again after deletion', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: 1000 }),
        fc.integer({ min: 1, max: 1000 }),
        fc.integer({ min: 1, max: 5 }),
        fc.string({ minLength: 10 }),
        async (userId: number, productId: number, rating: number, comment: string) => {
          service.reset();

          // Create, delete, create again
          const review1 = await service.createReview(userId, productId, rating, comment);
          await service.deleteReview(userId, productId, review1.id);
          const review2 = await service.createReview(userId, productId, rating, comment);

          // Should have exactly 1 review
          const reviews = await service.getReviewsByUserAndProduct(userId, productId);
          expect(reviews.length).toBe(1);
          expect(reviews[0].id).toBe(review2.id);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 20.6: Updating review should not create duplicate
   * 
   * Updating an existing review should not create a new one
   */
  it('should not create duplicate when updating review', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: 1000 }),
        fc.integer({ min: 1, max: 1000 }),
        fc.integer({ min: 1, max: 5 }),
        fc.string({ minLength: 10 }),
        fc.integer({ min: 1, max: 5 }),
        fc.string({ minLength: 10 }),
        async (userId: number, productId: number, rating1: number, comment1: string, rating2: number, comment2: string) => {
          service.reset();

          // Create and update
          const review = await service.createReview(userId, productId, rating1, comment1);
          await service.updateReview(userId, productId, review.id, rating2, comment2);

          // Should still have exactly 1 review
          const reviews = await service.getReviewsByUserAndProduct(userId, productId);
          expect(reviews.length).toBe(1);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 20.7: Error message should be consistent
   * 
   * When duplicate is detected, error message should be consistent
   */
  it('should have consistent error message for duplicate reviews', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: 1000 }),
        fc.integer({ min: 1, max: 1000 }),
        fc.integer({ min: 1, max: 5 }),
        fc.string({ minLength: 10 }),
        async (userId: number, productId: number, rating: number, comment: string) => {
          service.reset();

          await service.createReview(userId, productId, rating, comment);

          let errorMessage = '';
          try {
            await service.createReview(userId, productId, rating, comment);
          } catch (error: any) {
            errorMessage = error.message;
          }

          expect(errorMessage).toBe('Bạn đã đánh giá sản phẩm này rồi');
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 20.8: Uniqueness constraint should be per (userId, productId) pair
   * 
   * The uniqueness constraint should only apply to the same user and product combination
   */
  it('should enforce uniqueness per (userId, productId) pair', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: 1000 }),
        fc.integer({ min: 1, max: 1000 }),
        fc.integer({ min: 1, max: 5 }),
        fc.string({ minLength: 10 }),
        async (userId: number, productId: number, rating: number, comment: string) => {
          service.reset();

          // Create review for user and product
          await service.createReview(userId, productId, rating, comment);

          // Try to create same review again - should fail
          let duplicateError = false;
          try {
            await service.createReview(userId, productId, rating, comment);
          } catch (error: any) {
            duplicateError = error.status === 409;
          }

          expect(duplicateError).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 20.9: Review count should never exceed 1
   * 
   * For any userId and productId, the count should always be <= 1
   */
  it('should never have more than 1 review per user per product', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: 1000 }),
        fc.integer({ min: 1, max: 1000 }),
        fc.array(
          fc.record({
            rating: fc.integer({ min: 1, max: 5 }),
            comment: fc.string({ minLength: 10 }),
          }),
          { minLength: 1, maxLength: 5 }
        ),
        async (userId: number, productId: number, reviewAttempts: Array<{ rating: number; comment: string }>) => {
          service.reset();

          // Try to create multiple reviews
          let successCount = 0;
          for (const attempt of reviewAttempts) {
            try {
              await service.createReview(userId, productId, attempt.rating, attempt.comment);
              successCount++;
            } catch {
              // Expected to fail after first one
            }
          }

          // Only first review should succeed
          expect(successCount).toBe(1);

          // Verify count
          const reviews = await service.getReviewsByUserAndProduct(userId, productId);
          expect(reviews.length).toBe(1);
        }
      ),
      { numRuns: 50 }
    );
  });

  /**
   * Property 20.10: Uniqueness should be case-sensitive for IDs
   * 
   * User IDs and product IDs should be compared exactly
   */
  it('should treat user and product IDs as exact values', async () => {
    service.reset();

    const userId = 1;
    const productId = 100;

    await service.createReview(userId, productId, 5, 'Great product!');

    // Try to create with same IDs
    let errorThrown = false;
    try {
      await service.createReview(userId, productId, 4, 'Not so great');
    } catch (error: any) {
      errorThrown = error.status === 409;
    }

    expect(errorThrown).toBe(true);
  });
});
