import { useEffect, useState, type ComponentType } from "react";
import type { ProjectionPoint } from "@/lib/interest";
import { formatVnd } from "@/lib/money";

type Props = {
  points: ProjectionPoint[];
  showPlan: boolean;
};

export function GrowthChart(props: Props) {
  const [Inner, setInner] = useState<ComponentType<Props> | null>(null);

  useEffect(() => {
    let alive = true;
    void import("@/components/growth-chart-inner").then((mod) => {
      if (alive) setInner(() => mod.GrowthChartInner);
    });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="panel p-4">
      <h2 className="text-base font-semibold">12 tháng tới</h2>
      <p className="mt-1 text-sm text-muted">
        Nét liền là tiền đã ghi trong sổ, tính tiếp tới từng mốc. Nét đứt cộng thêm phần còn thiếu
        so với mục tiêu gửi mỗi tháng, theo lãi suất mặc định.
      </p>
      <div className="mt-4 h-64">
        {Inner ? <Inner {...props} /> : <div className="h-full rounded-lg bg-sunken" />}
      </div>
      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted">Nếu không gửi thêm</dt>
          <dd className="font-medium tabular-nums">{formatVnd(props.points.at(-1)?.recorded ?? 0)}</dd>
        </div>
        {props.showPlan ? (
          <div>
            <dt className="text-muted">Nếu gửi đủ mục tiêu</dt>
            <dd className="font-medium tabular-nums text-positive">
              {formatVnd(props.points.at(-1)?.ifRegular ?? 0)}
            </dd>
          </div>
        ) : (
          <div>
            <dt className="text-muted">Nếu gửi đủ mục tiêu</dt>
            <dd>Đặt số tiền mỗi tháng để thấy đường này.</dd>
          </div>
        )}
      </dl>
    </div>
  );
}
