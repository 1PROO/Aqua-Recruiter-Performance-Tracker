import { Card, CardContent, Skeleton } from "@/components/ui";

export default function AdminAuditLoading() {
  return (
    <div className="flex min-w-0 flex-col gap-6" aria-busy="true">
      {/* Header skeleton */}
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>

      {/* Filters skeleton */}
      <Card>
        <CardContent className="grid grid-cols-1 gap-3 p-4 sm:p-5 md:grid-cols-12">
          <Skeleton className="h-11 md:col-span-5" />
          <Skeleton className="h-11 md:col-span-3" />
          <Skeleton className="h-11 md:col-span-4" />
        </CardContent>
      </Card>

      {/* Rows skeleton */}
      <div className="flex flex-col gap-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <Card key={index}>
            <CardContent className="flex items-center justify-between gap-4 p-4">
              <div className="flex min-w-0 flex-col gap-2">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-3 w-32" />
              </div>
              <Skeleton className="h-9 w-24 shrink-0" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
