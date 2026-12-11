"use client";

import type {
  PaginationOptions,
  PaginationResult,
} from "car-parking-reservation-library";
import { useEffect, useState, type JSX } from "react";
import {
  Alert,
  Button,
  Form,
  InputGroup,
  Pagination,
  Table,
} from "react-bootstrap";

export interface SearchTableProps {
  fetcher(opts: PaginationOptions): Promise<any>;
  headers: string[];
  renderRow?: (item: any, index: number) => JSX.Element;
}

export function SearchTable({ fetcher, headers, renderRow }: SearchTableProps) {
  const [searchText, setSearchText] = useState("");
  const [data, setData] = useState<any[]>([]);

  const [orderBy, setOrderBy] = useState<string>("id");
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(10);
  const [sort, setSort] = useState<"ASC" | "DESC">("ASC");

  const [totalPages, setTotalPages] = useState<number>(0);
  const [totalItems, setTotalItems] = useState<number>(0);

  const [error, setError] = useState<Error | null>(null);

  function renderHeader() {
    return headers.map((header, index) => (
      <th key={index} scope="col">
        {header}
      </th>
    ));
  }

  function defaultRenderRow(item: any, index: number) {
    return (
      <tr key={index}>
        {Object.values(item).map((value: any, index) => (
          <td key={index}>{value}</td>
        ))}
      </tr>
    );
  }

  function showRow() {
    if (renderRow) {
      return data.map(renderRow);
    }

    return data.map(defaultRenderRow);
  }

  function showError() {
    if (!error) return null;

    return (
      <Alert variant="danger" className="my-5">
        {error.name} {error.message}
      </Alert>
    );
  }

  function loadData(
    page: number,
    limit: number,
    orderBy: string,
    sort: "ASC" | "DESC",
    searchText: string
  ) {
    setPage(page);
    setLimit(limit);
    setOrderBy(orderBy);
    setSort(sort);
    setSearchText(searchText);

    console.log("request fetch page", page);

    fetcher({
      page: page,
      limit: limit,
      order_by: orderBy,
      sort_by: sort,
      search: searchText,
    })
      .then((res: PaginationResult<any>) => {
        console.log("SearchTable loadData", res);

        setData(res.data);
        setTotalPages(res.total_page);
        setTotalItems(res.total_items);
      })
      .catch((err) => setError(err));
  }

  function onSearchPress() {
    setPage(1);
    loadData(page, limit, orderBy, sort, searchText);
  }

  function renderPagination() {
    if (totalPages <= 1) {
      return null;
    }

    return (
      <>
        <Pagination>
          <Pagination.Prev
            onClick={() => {
              if (page > 1) {
                const newPage = page - 1;
                loadData(newPage, limit, orderBy, sort, searchText);
              }
            }}
          ></Pagination.Prev>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
            <Pagination.Item
              key={num}
              active={num === page}
              onClick={() => {
                console.log("click pagination page", num);
                loadData(num, limit, orderBy, sort, searchText);
              }}
            >
              {num}
            </Pagination.Item>
          ))}

          <Pagination.Next
            onClick={() => {
              if (page < totalPages) {
                const newPage = page + 1;
                loadData(newPage, limit, orderBy, sort, searchText);
              }
            }}
          ></Pagination.Next>
        </Pagination>
      </>
    );
  }

  useEffect(() => {
    loadData(1, 10, "id", "ASC", "");
  }, []);

  return (
    <>
      {showError()}

      <InputGroup className="my-5">
        <Form.Control
          placeholder="Search..."
          onChange={(e) => setSearchText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") onSearchPress();
          }}
        />
        <Button variant="outline-secondary" onClick={() => onSearchPress()}>
          Search
        </Button>
      </InputGroup>

      <Table striped>
        <thead>
          <tr>{renderHeader()}</tr>
        </thead>
        <tbody>{showRow()}</tbody>
      </Table>

      {renderPagination()}

      {`Record: ${totalItems} items. Total ${totalPages} page(s)`}
    </>
  );
}
