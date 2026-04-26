import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Pagination } from '../../components/ui/pagination';
import { paymentsService } from '../../../lib/services/payments.service';
import { formatCurrency, formatDate } from '../../../lib/utils';
import { CreditCard, Plus, Loader2, Download } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function PaymentsPage() {
  const { t } = useTranslation();
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  const { data, isLoading } = useQuery({
    queryKey: ['payments', currentPage],
    queryFn: () => paymentsService.getAll({ 
        page: currentPage,
        limit: itemsPerPage
    }),
  });

  const paymentsResponse = data || { total: 0, items: [] };
  const payments = paymentsResponse.items;
  const totalCount = paymentsResponse.total;
  const totalPages = Math.ceil(totalCount / itemsPerPage);

  const currentPageAmount = payments.reduce((sum, payment) => sum + payment.amount, 0);
  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t('payments.title')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('payments.desc')}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <Download className="h-4 w-4" />
            {t('payments.export')}
          </Button>
          <Button>
            <Plus className="h-4 w-4" />
            {t('payments.record')}
          </Button>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
      >
        <Card className="border-primary/20 bg-primary/[0.03] dark:bg-primary/[0.06]">
          <CardContent className="p-6">
            <div className="text-center">
                <p className="text-sm text-muted-foreground mb-1">{t('payments.page_revenue')}</p>
                <p className="text-3xl font-semibold tracking-tight text-success">{formatCurrency(currentPageAmount)}</p>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.16 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-4.5 w-4.5" />
              {t('payments.history', { count: totalCount })}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : payments.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">{t('payments.no_payments')}</div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-3 px-4 text-xs font-medium uppercase tracking-wider text-muted-foreground">{t('payments.table.student')}</th>
                        <th className="text-left py-3 px-4 text-xs font-medium uppercase tracking-wider text-muted-foreground">{t('payments.table.group')}</th>
                        <th className="text-left py-3 px-4 text-xs font-medium uppercase tracking-wider text-muted-foreground">{t('payments.table.amount')}</th>
                        <th className="text-left py-3 px-4 text-xs font-medium uppercase tracking-wider text-muted-foreground">{t('payments.table.date')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payments.map((payment, i) => (
                        <motion.tr
                          key={payment.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 0.2 + i * 0.03 }}
                          className="border-b border-border/50 transition-colors duration-150 hover:bg-accent/50"
                        >
                          <td className="py-3 px-4">
                            <div className="text-sm font-medium">{payment.student?.full_name}</div>
                          </td>
                          <td className="py-3 px-4 text-sm text-muted-foreground">
                            {payment.group?.name}
                          </td>
                          <td className="py-3 px-4">
                            <div className="text-sm font-semibold text-success">
                              {formatCurrency(payment.amount)}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-sm text-muted-foreground">
                            {formatDate(payment.date)}
                          </td>
                        </motion.tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-6 flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">
                    {t('users.table.showing', { count: payments.length, total: totalCount })}
                  </p>
                  <Pagination 
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={setCurrentPage}
                  />
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
