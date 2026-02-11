# Bolt's Performance Journal 

## Critical Learnings for GeoVibes

---

## 2026-02-11 - Profile Processing Cache Invalidation Pattern

**Learning:** The dashboard API was re-processing all employee data (E-R-K calculations) on every single request, even when the underlying JSON data hadn't changed. With just 17 employees this took ~2.4ms, but this would scale linearly with employee count.

**Key Insight:** File modification time (mtime) checking is a simple but effective cache invalidation strategy for file-based data stores. By caching processed profiles and comparing the data file's mtime, we achieve O(1) cache hits vs O(n) processing for n employees.

**Cache Invalidation Strategy:**
1. Store processed profiles in memory cache
2. Store the data file's mtime when cache was populated  
3. On each request: check if current mtime > cached mtime
4. If data is saved: explicitly clear the profiles cache

**Performance Impact:**
- Cache hit: ~0.08ms (30x faster)
- Cache miss: ~2.4ms (same as before)
- With 1000 employees, estimated cache hit would be ~0.1ms vs ~50ms processing

**Action:** Always look for repeated expensive computations in API endpoints. If the computation is deterministic (same input always produces same output) and the input changes infrequently, add caching with mtime-based invalidation.

---

## Performance Patterns for This Codebase

### File-Based Data Caching
This app uses JSON files as a database. Two-level caching is effective:
1. **Raw data cache** (pickle) - avoid re-parsing JSON
2. **Processed data cache** (profiles) - avoid re-calculating E-R-K pillars

### When to Invalidate
- After `save_data()` - clear processed cache
- On mtime change - rebuild cache on next read
- Thread-safe using separate locks for each cache level

### Measurement
Use `time.time()` before/after function calls to measure in ms:
```python
import time
start = time.time()
result = expensive_function()
print(f"Took {(time.time()-start)*1000:.2f}ms")
```
