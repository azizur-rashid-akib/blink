import { Skeleton } from "@/components/ui/skeleton";

export default function ChatsLoading() {
  return (
    <main className="h-dvh p-0 sm:p-3 lg:p-5">
      <div className="glass mx-auto grid h-full max-w-[1500px] overflow-hidden rounded-none sm:rounded-[2rem] md:grid-cols-[360px_minmax(0,1fr)]">
        <div className="space-y-4 p-5"><Skeleton className="h-12 w-36" /><Skeleton className="h-11 w-full" />{Array.from({ length: 7 }).map((_, index) => <Skeleton key={index} className="h-16 w-full rounded-2xl" />)}</div>
        <div className="hidden place-items-center border-l md:grid"><Skeleton className="h-52 w-72 rounded-[2rem]" /></div>
      </div>
    </main>
  );
}
