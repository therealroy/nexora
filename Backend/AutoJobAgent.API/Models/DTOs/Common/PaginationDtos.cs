namespace AutoJobAgent.Application.DTOs.Common;

public class PaginationRequestDto
{
    public int PAGE { get; set; } = 1;
    public int PAGE_SIZE { get; set; } = 20;
}

public class PaginationResponseDto<T>
{
    public IReadOnlyList<T> ITEMS { get; set; } = new List<T>();
    public int PAGE { get; set; }
    public int PAGE_SIZE { get; set; }
    public int TOTAL_COUNT { get; set; }
    public int TOTAL_PAGES => (int)Math.Ceiling(TOTAL_COUNT / (double)PAGE_SIZE);
    public bool HAS_PREVIOUS => PAGE > 1;
    public bool HAS_NEXT => PAGE < TOTAL_PAGES;

    public PaginationResponseDto() { }

    public PaginationResponseDto(IReadOnlyList<T> items, int totalCount, int page, int pageSize)
    {
        ITEMS = items;
        TOTAL_COUNT = totalCount;
        PAGE = page;
        PAGE_SIZE = pageSize;
    }
}
