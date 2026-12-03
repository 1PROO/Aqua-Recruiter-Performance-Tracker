import { Card, CardContent, Skeleton } from "@/components/ui";

export default function RequestsLoading() {
  return (
    <div className="flex min-w-0 flex-col gap-5" aria-busy="true">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-8 w-52 max-w-full" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <Skeleton className="h-11 w-36" />
      </div>

      <Card>
        <CardContent className="grid grid-cols-1 gap-3 p-4 sm:p-5 md:grid-cols-12">
          <Skeleton className="h-11 md:col-span-5" />
          <Skeleton className="h-11 md:col-span-3" />
          <Skeleton className="h-11 md:col-span-4" />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <Card key={index}>
            <CardContent className="flex flex-col gap-3 p-5">
              <Skeleton className="h-6 w-48 max-w-full" />
              <Skeleton className="h-4 w-36 max-w-full" />
              <Skeleton className="h-16 w-full" />
              <div className="flex gap-2">
                <Skeleton className="h-11 flex-1" />
                <Skeleton className="h-11 flex-1" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
