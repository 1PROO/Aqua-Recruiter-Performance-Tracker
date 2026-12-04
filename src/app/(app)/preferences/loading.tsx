import { Card, CardContent, CardHeader, Skeleton } from "@/components/ui";

export default function PreferencesLoading() {
  return (
    <div className="flex min-w-0 flex-col gap-6" aria-busy="true">
      {/* Header skeleton */}
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>

      {/* 2 preference cards skeleton */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, index) => (
          <Card key={index} className="min-w-0">
            <CardHeader>
              <div className="flex items-center gap-2.5">
                <Skeleton className="h-5 w-5 shrink-0 rounded-full" />
                <div className="flex flex-col gap-1.5">
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-3.5 w-56 max-w-full" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <Skeleton className="h-14 w-full rounded-md" />
              <Skeleton className="h-14 w-full rounded-md" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
