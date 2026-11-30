import { useState } from "react";
import { addDaysToDateString, toDateString, type Food, type FoodInput, type ZoneId } from "@/lib/fridge";
import { useFoods } from "@/hooks/use-foods";
import { Button } from "@/components/ui/button";

interface Props {
  initial?: Food;
  defaultZone?: ZoneId | undefined;
  onSubmit: (f: FoodInput) => void;
  onDelete?: () => void;
  onCancel: () => void;
}

export function FoodForm({ initial, defaultZone, onSubmit, onDelete, onCancel }: Props) {
  const { zones } = useFoods();
  const [name, setName] = useState(initial?.name ?? "");
  const [zone, setZone] = useState<ZoneId | "">(initial?.zone ?? defaultZone ?? "");
  const [purchasedAt, setPurchasedAt] = useState(initial ? initial.purchasedAt ?? "" : toDateString(new Date()));
  const [expiresAt, setExpiresAt] = useState(initial?.expiresAt ?? "");
  const [registeredAt, setRegisteredAt] = useState(initial?.registeredAt ?? toDateString(new Date()));
  const [consumeWithinDays, setConsumeWithinDays] = useState(String(initial?.consumeWithinDays ?? 15));
  const [quantity, setQuantity] = useState(String(initial?.quantity ?? 1));
  const [memo, setMemo] = useState(initial?.memo ?? "");
  const [errors, setErrors] = useState<Partial<Record<"name" | "zone" | "quantity" | "expiresAt", string>>>({});
  const [confirmDel, setConfirmDel] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: Partial<Record<"name" | "zone" | "quantity" | "expiresAt", string>> = {};
    if (!name.trim()) er.name = "식품 이름을 입력해 주세요.";
    if (!zone) er.zone = "보관 위치를 선택해 주세요.";
    const q = Number(quantity);
    if (!Number.isInteger(q) || q < 1) er.quantity = "수량은 1 이상의 정수로 입력해 주세요.";
    if (purchasedAt && expiresAt && expiresAt < purchasedAt) er.expiresAt = "소비기한이 구매일보다 빠릅니다.";
    setErrors(er);
    if (Object.keys(er).length) return;
    onSubmit({
      name: name.trim(),
      zone: zone as ZoneId,
      purchasedAt: purchasedAt || null,
      registeredAt,
      consumeWithinDays: consumeWithinDays === "none" ? null : Number(consumeWithinDays),
      expiresAt: expiresAt || null,
      quantity: q,
      memo: memo.trim(),
    });
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div>
        <label className="field-label" htmlFor="f-name">식품 이름 <span className="text-destructive">*</span></label>
        <input id="f-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="예: 우유" maxLength={40} />
        {errors.name && <p className="field-error">{errors.name}</p>}
      </div>
      <div>
        <span className="field-label">보관 위치 <span className="text-destructive">*</span></span>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {zones.map((z) => (
            <Button variant="ghost" type="button" key={z.id} onClick={() => setZone(z.id)} aria-pressed={zone === z.id} className={`zone-pick h-auto whitespace-normal ${zone === z.id ? "zone-pick-on" : ""}`}>
              <span className="text-lg">{z.emoji}</span>
              <span>{z.label}</span>
            </Button>
          ))}
        </div>
        {errors.zone && <p className="field-error">{errors.zone}</p>}
      </div>
      <div>
        <label className="field-label" htmlFor="f-r">등록일</label>
        <input id="f-r" type="date" required className="input" value={registeredAt} onChange={(e) => setRegisteredAt(e.target.value)} />
      </div>
      <div>
        <label className="field-label" htmlFor="f-c">소비 예정 기간</label>
        <select id="f-c" className="input" value={consumeWithinDays} onChange={(e) => setConsumeWithinDays(e.target.value)}>
          <option value="7">7일 이내</option>
          <option value="15">15일 이내</option>
          <option value="30">30일 이내</option>
          <option value="60">60일 이내</option>
          <option value="none">설정 안 함</option>
        </select>
        {consumeWithinDays !== "none" && <p className="mt-1 text-xs text-muted-foreground">소비 목표일: {addDaysToDateString(registeredAt, Number(consumeWithinDays))}</p>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="field-label" htmlFor="f-p">구매일</label>
          <input id="f-p" type="date" className="input" value={purchasedAt} onChange={(e) => setPurchasedAt(e.target.value)} />
        </div>
        <div>
          <label className="field-label" htmlFor="f-e">소비기한</label>
          <input id="f-e" type="date" className="input" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
        </div>
      </div>
      {errors.expiresAt && <p className="field-error">{errors.expiresAt}</p>}
      <div>
        <label className="field-label" htmlFor="f-q">수량</label>
        <input id="f-q" type="number" min={1} step={1} inputMode="numeric" className="input" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
        {errors.quantity && <p className="field-error">{errors.quantity}</p>}
      </div>
      <div>
        <label className="field-label" htmlFor="f-m">메모</label>
        <textarea id="f-m" className="input min-h-20 py-2" value={memo} onChange={(e) => setMemo(e.target.value)} maxLength={200} placeholder="선택 사항" />
      </div>

      {confirmDel ? (
        <div className="rounded-2xl bg-danger-soft p-4">
          <p className="mb-3 text-sm">정말 이 식품을 삭제할까요? 되돌릴 수 없어요.</p>
          <div className="flex gap-2">
            <button type="button" className="btn btn-danger flex-1" onClick={onDelete}>삭제</button>
            <button type="button" className="btn btn-outline flex-1" onClick={() => setConfirmDel(false)}>취소</button>
          </div>
        </div>
      ) : (
        <div className="flex gap-2 pt-1">
          {onDelete && <button type="button" className="btn btn-outline-danger" onClick={() => setConfirmDel(true)}>삭제</button>}
          <button type="button" className="btn btn-outline ml-auto" onClick={onCancel}>취소</button>
          <button type="submit" className="btn btn-primary">{initial ? "저장" : "등록"}</button>
        </div>
      )}
    </form>
  );
}
