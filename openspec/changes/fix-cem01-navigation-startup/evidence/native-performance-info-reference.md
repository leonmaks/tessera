# Native counter reference

Microsoft's primary API documentation describes GetPerformanceInfo as returning PERFORMANCE_INFORMATION; the size argument is bytes, and false is an error requiring GetLastError. The structure's commit values count pages; multiplying by PageSize gives bytes. CommitLimit can change as the paging file changes. This is a current native snapshot, not historical evidence or a resource rejection threshold.

Sources inspected2026-11-14: [GetPerformanceInfo](https://learn.microsoft.com/en-us/windows/win32/api/psapi/nf-psapi-getperformanceinfo) and [PERFORMANCE_INFORMATION](https://learn.microsoft.com/en-us/windows/win32/api/psapi/ns-psapi-performance_information).
