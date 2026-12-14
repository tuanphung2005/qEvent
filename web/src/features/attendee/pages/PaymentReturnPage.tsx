import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toApiError } from "@/lib/api/errors";
import { routes } from "@/lib/routes";
import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { usePaymentTransaction } from "../api";

/**
 * The provider's browser redirect. It never decides the payment state: it maps
 * the provider reference to our transaction and sends the buyer to the order,
 * which the server has already updated (or will update from the IPN).
 */
export function PaymentReturnPage() {
  const [params] = useSearchParams();
  const transactionId =
    params.get("orderCode") ??
    params.get("vnp_TxnRef") ??
    params.get("orderId") ??
    params.get("transactionId") ??
    undefined;
  const query = usePaymentTransaction(transactionId);
  const navigate = useNavigate();

  useEffect(() => {
    const orderId = query.data?.order.id;
    if (orderId) navigate(`${routes.myOrder(orderId)}?payment=return`, { replace: true });
  }, [navigate, query.data?.order.id]);

  if (!transactionId) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-title">Không đọc được giao dịch</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Cổng thanh toán không trả về mã giao dịch. Mở lại đơn hàng để kiểm tra trạng thái.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (query.isError) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-title">Không mở được giao dịch</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">{toApiError(query.error).message}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-title">Đang xác nhận thanh toán</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            Đang quay lại đơn hàng. Trạng thái thanh toán do cổng thanh toán xác nhận, không phụ
            thuộc vào trang này.
          </p>
          <Skeleton className="h-20 rounded-card" />
        </CardContent>
      </Card>
    </div>
  );
}
