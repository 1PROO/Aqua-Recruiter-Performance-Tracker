import { Card, CardContent, Skeleton } from "@/components/ui";

export default function RequestDetailLoading() {
  return (
    <div className="flex min-w-0 flex-col gap-5" aria-busy="true">
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-11 w-40" />
        <Skeleton className="h-11 w-36" />
      </div>

      <Card>
        <CardContent className="flex flex-col gap-4 p-5">
          <Skeleton className="h-8 w-56 max-w-full" />
          <Skeleton className="h-4 w-64 max-w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-14 w-full" />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-col gap-3 p-5">
          <Skeleton className="h-6 w-48 max-w-full" />
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-14 w-full" />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
