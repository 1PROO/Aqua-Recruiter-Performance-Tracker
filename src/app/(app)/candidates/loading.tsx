import { Card, CardContent, Skeleton } from "@/components/ui";

export default function CandidatesLoading() {
  return (
    <div className="flex min-w-0 flex-col gap-5" aria-busy="true">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-11 w-36" />
          <Skeleton className="h-11 w-32" />
        </div>
      </div>

      <Card>
        <CardContent className="grid grid-cols-1 gap-3 p-4 sm:p-5 md:grid-cols-12">
          <Skeleton className="h-11 md:col-span-4" />
          <Skeleton className="h-11 md:col-span-3" />
          <Skeleton className="h-11 md:col-span-3" />
          <Skeleton className="h-11 md:col-span-2" />
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3">
        {Array.from({ length: 4 }).map((_, index) => (
          <Card key={index}>
            <CardContent className="flex items-center justify-between gap-4 p-4">
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <Skeleton className="h-5 w-44 max-w-full" />
                <Skeleton className="h-4 w-64 max-w-full" />
              </div>
              <Skeleton className="h-9 w-24 shrink-0" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
