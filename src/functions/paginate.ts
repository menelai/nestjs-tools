import {SelectQueryBuilder} from 'typeorm';

import {PaginationOptions} from '@/classes/pagination-options.dto';

export interface PaginationMeta {
  /** Номер текущей страницы */
  currentPage: number;
  /** Количество элементов на текущей странице */
  itemCount: number;
  /** Запрошенное количество элементов на страницу */
  itemsPerPage: number;
  /** Общее количество элементов */
  totalItems?: number;
  /** Общее количество страниц */
  totalPages?: number;
}

export interface Pagination<T> {
  items: T[];
  meta: PaginationMeta;
}

/**
 * Пагинация выборки постранично.
 *
 * Совместимо с TypeORM ^0.3.22 и ^1. Реализация не зависит от nestjs-typeorm-paginate,
 * возвращаемая структура ({items, meta}) совпадает с прежней.
 *
 * @param builder — запрос
 * @param pagination — опции пагинации; limit === 0 — без ограничения количества
 * @param callbackAfterCount — промежуточное действие после подсчета количества
 * (например, можно установить addOrderBy, не нужный в подсчете)
 */
export async function paginate<T>(
  builder: SelectQueryBuilder<T>,
  pagination: PaginationOptions,
  callbackAfterCount?: () => void | Promise<void>,
): Promise<Pagination<T>> {
  const totalItems = pagination.limit === 0 ? 0 : await builder.getCount();

  // Чтобы не запрашивать, когда ничего не найдено
  if (totalItems === 0 && pagination.limit) {
    return {
      items: [],
      meta: {
        currentPage: pagination.page,
        itemCount: 0,
        itemsPerPage: pagination.limit,
        totalItems,
        totalPages: 1,
      },
    };
  }

  await callbackAfterCount?.();

  const items = await (pagination.limit
    ? builder.take(pagination.limit).skip(pagination.limit * (pagination.page - 1))
    : builder
  ).getMany();

  return {
    items,
    meta: {
      currentPage: pagination.page,
      itemCount: items.length,
      itemsPerPage: pagination.limit,
      totalItems,
      totalPages: Math.max(Math.ceil(totalItems / pagination.limit), 1),
    },
  };
}
