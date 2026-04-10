import * as React from "react";
import {
  flexRender,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type ColumnFiltersState,
  type SortingState,
  type VisibilityState,
} from "@tanstack/react-table";
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts";
import { useMutation, useQuery } from "convex/react";
import { api } from "api/convex";
import { toast } from "sonner";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CheckCircleIcon,
  SpinnerIcon,
  ColumnsIcon,
  CaretDownIcon,
  CaretDoubleLeftIcon,
  CaretLeftIcon,
  CaretRightIcon,
  CaretDoubleRightIcon,
  TrendUpIcon,
  UserIcon,
  InstagramLogoIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { AddLeadDialog } from "./add-lead-dialog";

export const leadSchema = z.object({
  _id: z.string(),
  name: z.string().optional(),
  instaUsername: z.string().optional(),
  isInitatied: z.boolean().optional(),
  isLoomSent: z.boolean().optional(),
  isClosed: z.boolean().optional(),
  isJuiced: z.boolean().optional(),
  isScheduled: z.boolean().optional(),
  validationStatus: z.enum(["PENDING", "LOADING", "REFUSED", "VALIDATED"]),
  source: z.enum(["SUGGESTED", "FOLLOWED", "NEITHER"]).optional(),
  status: z.enum(["FINISHED", "PROCESSING", "IDLE"]).optional(),
  initiationDate: z.number().optional(),
  followUps: z.array(z.any()).optional(),
});

type Lead = z.infer<typeof leadSchema>;

type LeadUpdatePayload = Partial<
  Pick<
    Lead,
    "isInitatied" | "isLoomSent" | "isJuiced" | "isScheduled" | "isClosed"
  >
>;

const checkboxClassName = "border-muted-foreground text-foreground";

const createColumns = (
  onDelete: (lead: Lead) => void,
  onSelect: (lead: Lead) => void,
  onUpdate: (leadId: Lead["_id"], updates: LeadUpdatePayload) => void,
): ColumnDef<Lead>[] => [
  {
    id: "select",
    header: ({ table }) => (
      <div className="flex items-center justify-center">
        <Checkbox
          checked={table.getIsAllPageRowsSelected()}
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Select all"
          onClick={(event) => event.stopPropagation()}
          className={checkboxClassName}
        />
      </div>
    ),
    cell: ({ row }) => (
      <div className="flex items-center justify-center">
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label="Select row"
          onClick={(event) => event.stopPropagation()}
          className={checkboxClassName}
        />
      </div>
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: "name",
    header: "Lead",
    cell: ({ row }) => (
      <button
        type="button"
        className="flex w-full items-center gap-2 text-left"
        onClick={(event) => {
          event.stopPropagation();
          onSelect(row.original);
        }}
      >
        <UserIcon className="size-4 text-muted-foreground" />
        <span className="font-medium">{row.original.name || "N/A"}</span>
      </button>
    ),
  },
  {
    accessorKey: "instaUsername",
    header: "Instagram",
    cell: ({ row }) => (
      <div className="flex items-center gap-2 text-muted-foreground">
        <InstagramLogoIcon className="size-4" />
        <span>{row.original.instaUsername || "N/A"}</span>
      </div>
    ),
  },
  {
    accessorKey: "validationStatus",
    header: "Status",
    cell: ({ row }) => (
      <Badge variant="outline" className="px-1.5 text-muted-foreground">
        {row.original.validationStatus === "VALIDATED" ? (
          <CheckCircleIcon className="fill-green-500 dark:fill-green-400 mr-1" />
        ) : row.original.validationStatus === "LOADING" ? (
          <SpinnerIcon className="animate-spin mr-1" />
        ) : null}
        {row.original.validationStatus || "N/A"}
      </Badge>
    ),
  },
  {
    accessorKey: "isInitatied",
    header: "Initiated",
    cell: ({ row }) => (
      <div className="flex items-center justify-center">
        <Checkbox
          checked={!!row.original.isInitatied}
          onCheckedChange={(value) =>
            onUpdate(row.original._id, { isInitatied: !!value })
          }
          onClick={(event) => event.stopPropagation()}
          className={checkboxClassName}
        />
      </div>
    ),
  },
  {
    accessorKey: "isLoomSent",
    header: "Loom Sent",
    cell: ({ row }) => (
      <div className="flex items-center justify-center">
        <Checkbox
          checked={!!row.original.isLoomSent}
          onCheckedChange={(value) =>
            onUpdate(row.original._id, { isLoomSent: !!value })
          }
          onClick={(event) => event.stopPropagation()}
          className={checkboxClassName}
        />
      </div>
    ),
  },
  {
    accessorKey: "isJuiced",
    header: "Juiced",
    cell: ({ row }) => (
      <div className="flex items-center justify-center">
        <Checkbox
          checked={!!row.original.isJuiced}
          onCheckedChange={(value) =>
            onUpdate(row.original._id, { isJuiced: !!value })
          }
          onClick={(event) => event.stopPropagation()}
          className={checkboxClassName}
        />
      </div>
    ),
  },
  {
    accessorKey: "isScheduled",
    header: "Scheduled",
    cell: ({ row }) => (
      <div className="flex items-center justify-center">
        <Checkbox
          checked={!!row.original.isScheduled}
          onCheckedChange={(value) =>
            onUpdate(row.original._id, { isScheduled: !!value })
          }
          onClick={(event) => event.stopPropagation()}
          className={checkboxClassName}
        />
      </div>
    ),
  },
  {
    accessorKey: "isClosed",
    header: "Closed",
    cell: ({ row }) => (
      <div className="flex items-center justify-center">
        <Checkbox
          checked={!!row.original.isClosed}
          onCheckedChange={(value) =>
            onUpdate(row.original._id, { isClosed: !!value })
          }
          onClick={(event) => event.stopPropagation()}
          className={checkboxClassName}
        />
      </div>
    ),
  },
  {
    accessorKey: "followUps",
    header: "Follow Ups",
    cell: ({ row }) => {
      const count = row.original.followUps?.length;
      return (
        <div className="flex items-center justify-center">
          <Badge variant="outline">{count ?? "N/A"}</Badge>
        </div>
      );
    },
  },
  {
    accessorKey: "initiationDate",
    header: "Date",
    cell: ({ row }) => {
      const date = row.original.initiationDate
        ? new Date(row.original.initiationDate).toLocaleDateString()
        : "N/A";
      return <span className="text-muted-foreground">{date}</span>;
    },
  },
  {
    id: "delete",
    header: "Actions",
    cell: ({ row }) => (
      <div className="flex items-center justify-center">
        <Button
          variant="ghost"
          size="icon"
          className="text-destructive hover:text-destructive"
          onClick={(event) => {
            event.stopPropagation();
            onDelete(row.original);
          }}
        >
          <TrashIcon className="size-4" />
          <span className="sr-only">Delete lead</span>
        </Button>
      </div>
    ),
    enableSorting: false,
    enableHiding: false,
  },
];

export function LeadsTable({ data: initialData }: { data: Lead[] }) {
  const [data, setData] = React.useState(initialData);
  const patchLead = useMutation(api.leads.update);
  const deleteLead = useMutation(api.leads.deleteLead);

  React.useEffect(() => {
    setData(initialData);
  }, [initialData]);

  const [rowSelection, setRowSelection] = React.useState({});
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({});
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    [],
  );
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [pagination, setPagination] = React.useState({
    pageIndex: 0,
    pageSize: 10,
  });
  const [detailsOpen, setDetailsOpen] = React.useState(false);
  const [selectedLead, setSelectedLead] = React.useState<Lead | null>(null);

  const handleDelete = React.useCallback(
    async (lead: Lead) => {
      try {
        await deleteLead({ leadId: lead._id });
        setData((previous) => previous.filter((item) => item._id !== lead._id));
        toast(`Removed ${lead.name || lead._id}`);
      } catch (error) {
        console.error(error);
        toast.error("Failed to delete lead");
      }
    },
    [deleteLead, setData],
  );

  const handleLeadSelect = React.useCallback((lead: Lead) => {
    setSelectedLead(lead);
    setDetailsOpen(true);
  }, []);

  const handleLeadUpdate = React.useCallback(
    async (leadId: Lead["_id"], updates: LeadUpdatePayload) => {
      setData((previous) =>
        previous.map((item) =>
          item._id === leadId ? { ...item, ...updates } : item,
        ),
      );
      setSelectedLead((previous) =>
        previous && previous._id === leadId
          ? { ...previous, ...updates }
          : previous,
      );

      try {
        await patchLead({ leadId, patch: updates });
      } catch (error) {
        console.error(error);
        toast.error("Failed to update lead");
      }
    },
    [patchLead],
  );

  const columns = React.useMemo(
    () => createColumns(handleDelete, handleLeadSelect, handleLeadUpdate),
    [handleDelete, handleLeadSelect, handleLeadUpdate],
  );

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      columnVisibility,
      rowSelection,
      columnFilters,
      pagination,
    },
    getRowId: (row) => row._id,
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
  });
  const handleSheetChange = React.useCallback((open: boolean) => {
    setDetailsOpen(open);
    if (!open) {
      setSelectedLead(null);
    }
  }, []);

  const formattedInitiationDate = React.useMemo(() => {
    if (!selectedLead?.initiationDate) {
      return "N/A";
    }
    return new Date(selectedLead.initiationDate).toLocaleDateString();
  }, [selectedLead]);

  const progressFlags = React.useMemo(
    () =>
      selectedLead
        ? [
            { label: "Initiated", value: selectedLead.isInitatied },
            { label: "Loom Sent", value: selectedLead.isLoomSent },
            { label: "Juiced", value: selectedLead.isJuiced },
            { label: "Scheduled", value: selectedLead.isScheduled },
            { label: "Closed", value: selectedLead.isClosed },
          ]
        : [],
    [selectedLead],
  );

  const followUpsCount = selectedLead?.followUps?.length ?? 0;
  const childLeadsBySelectedParent =
    useQuery(
      api.leads.listByParentLeadId,
      selectedLead ? ({ parentLeadId: selectedLead._id } as any) : "skip",
    ) ?? [];

  const sourceLeadSections = React.useMemo(() => {
    const sections: Array<{
      key: "FOLLOWED" | "SUGGESTED";
      title: string;
      leads: Lead[];
      total: number;
      validated: number;
      processed: number;
    }> = [
      {
        key: "FOLLOWED",
        title: "Leads from Followings",
        leads: [],
        total: 0,
        validated: 0,
        processed: 0,
      },
      {
        key: "SUGGESTED",
        title: "Leads from Suggested",
        leads: [],
        total: 0,
        validated: 0,
        processed: 0,
      },
    ];

    return sections.map((section) => {
      const leadsBySource = childLeadsBySelectedParent.filter(
        (lead) => lead.source === section.key,
      );
      const validated = leadsBySource.filter(
        (lead) => lead.validationStatus === "VALIDATED",
      ).length;
      const processed = leadsBySource.filter(
        (lead) => lead.status === "FINISHED",
      ).length;

      return {
        ...section,
        leads: leadsBySource,
        total: leadsBySource.length,
        validated,
        processed,
      };
    });
  }, [childLeadsBySelectedParent]);

  React.useEffect(() => {
    if (selectedLead && !data.some((lead) => lead._id === selectedLead._id)) {
      setDetailsOpen(false);
      setSelectedLead(null);
    }
  }, [data, selectedLead]);

  return (
    <Sheet open={detailsOpen} onOpenChange={handleSheetChange}>
      <div className="w-full flex-col justify-start gap-6">
        <div className="flex items-center justify-between px-4 lg:px-6 mb-4">
          <div className="flex items-center gap-2">
            <Input
              placeholder="Filter leads..."
              value={
                (table.getColumn("name")?.getFilterValue() as string) ?? ""
              }
              onChange={(event) =>
                table.getColumn("name")?.setFilterValue(event.target.value)
              }
              className="h-8 w-[150px] lg:w-[250px]"
            />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <ColumnsIcon className="mr-2 h-4 w-4" />
                  Columns
                  <CaretDownIcon className="ml-2 h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-32">
                {table
                  .getAllColumns()
                  .filter(
                    (column) =>
                      typeof column.accessorFn !== "undefined" &&
                      column.getCanHide(),
                  )
                  .map((column) => {
                    return (
                      <DropdownMenuCheckboxItem
                        key={column.id}
                        className="capitalize"
                        checked={column.getIsVisible()}
                        onCheckedChange={(value) =>
                          column.toggleVisibility(!!value)
                        }
                      >
                        {column.id}
                      </DropdownMenuCheckboxItem>
                    );
                  })}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <AddLeadDialog />
        </div>
        <div className="relative flex flex-col gap-4 overflow-auto px-4 lg:px-6">
          <div className="overflow-hidden border border-border">
            <Table className="[&_td]:border-r [&_td]:border-border [&_td:last-child]:border-r-0 [&_th]:border-r [&_th]:border-border [&_th:last-child]:border-r-0">
              <TableHeader className="sticky top-0 z-10 bg-muted">
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => {
                      return (
                        <TableHead key={header.id} colSpan={header.colSpan}>
                          {header.isPlaceholder
                            ? null
                            : flexRender(
                                header.column.columnDef.header,
                                header.getContext(),
                              )}
                        </TableHead>
                      );
                    })}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows?.length ? (
                  table.getRowModel().rows.map((row) => (
                    <TableRow
                      key={row.id}
                      data-state={row.getIsSelected() && "selected"}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id}>
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext(),
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={table.getVisibleLeafColumns().length}
                      className="h-24 text-center"
                    >
                      No leads found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          <div className="flex items-center justify-between px-4 py-4">
            <div className="hidden flex-1 text-sm text-muted-foreground lg:flex">
              {table.getFilteredSelectedRowModel().rows.length} of{" "}
              {table.getFilteredRowModel().rows.length} lead(s) selected.
            </div>
            <div className="flex w-full items-center gap-8 lg:w-fit">
              <div className="flex w-fit items-center justify-center text-sm font-medium">
                Page {table.getState().pagination.pageIndex + 1} of{" "}
                {table.getPageCount()}
              </div>
              <div className="ml-auto flex items-center gap-2 lg:ml-0">
                <Button
                  variant="outline"
                  className="size-8"
                  size="icon"
                  onClick={() => table.previousPage()}
                  disabled={!table.getCanPreviousPage()}
                >
                  <span className="sr-only">Go to previous page</span>
                  <CaretLeftIcon />
                </Button>
                <Button
                  variant="outline"
                  className="size-8"
                  size="icon"
                  onClick={() => table.nextPage()}
                  disabled={!table.getCanNextPage()}
                >
                  <span className="sr-only">Go to next page</span>
                  <CaretRightIcon />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
      <SheetContent side="right" className="sm:max-w-md">
        {selectedLead ? (
          <>
            <SheetHeader>
              <SheetTitle className="text-base">
                {selectedLead.name || "Unnamed lead"}
              </SheetTitle>
              <SheetDescription>
                {selectedLead.instaUsername
                  ? `@${selectedLead.instaUsername}`
                  : "No Instagram username provided"}
              </SheetDescription>
            </SheetHeader>
            <div className="flex flex-col gap-4 p-4">
              <div className="grid gap-2 rounded-md border bg-muted/40 p-3">
                <div>
                  <p className="text-xs uppercase text-muted-foreground">
                    Lead ID
                  </p>
                  <p className="font-mono text-sm">{selectedLead._id}</p>
                </div>
                <div>
                  <p className="text-xs uppercase text-muted-foreground">
                    Validation Status
                  </p>
                  <Badge variant="outline" className="mt-1 w-fit">
                    {selectedLead.validationStatus || "N/A"}
                  </Badge>
                </div>
              </div>
              <div className="grid gap-1 rounded-md border p-3">
                <p className="text-xs uppercase text-muted-foreground">
                  Initiation Date
                </p>
                <p className="text-sm font-medium">{formattedInitiationDate}</p>
              </div>
              <Separator />
              <div className="grid gap-2 rounded-md border p-3">
                <p className="text-xs uppercase text-muted-foreground">
                  Progress
                </p>
                <div className="space-y-2">
                  {progressFlags.map((flag) => (
                    <div
                      key={flag.label}
                      className="flex items-center justify-between text-sm"
                    >
                      <span>{flag.label}</span>
                      <Badge
                        variant={flag.value ? "default" : "outline"}
                        className={
                          flag.value
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                            : "text-muted-foreground"
                        }
                      >
                        {flag.value ? "Yes" : "No"}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
              <div className="grid gap-1 rounded-md border p-3">
                <p className="text-xs uppercase text-muted-foreground">
                  Follow Ups
                </p>
                <p className="text-sm font-medium">
                  {followUpsCount > 0
                    ? `${followUpsCount} scheduled`
                    : "No follow ups yet"}
                </p>
              </div>
              <Separator />
              <div className="grid gap-2">
                {sourceLeadSections.map((section) => (
                  <Collapsible
                    key={section.key}
                    defaultOpen={section.total > 0}
                    className="group/collapsible rounded-md border"
                  >
                    <CollapsibleTrigger className="flex w-full items-center justify-between gap-3 p-3 text-left hover:bg-muted/40">
                      <div className="space-y-1">
                        <p className="text-sm font-medium">{section.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {section.total} leads • {section.validated} validated
                          • {section.processed} processed
                        </p>
                      </div>
                      <CaretRightIcon className="size-4 text-muted-foreground transition-transform group-data-open/collapsible:rotate-90" />
                    </CollapsibleTrigger>
                    <CollapsibleContent className="border-t p-3">
                      {section.leads.length > 0 ? (
                        <div className="space-y-2">
                          {section.leads.map((lead) => (
                            <div
                              key={lead._id}
                              className="flex items-center justify-between gap-2 rounded-md border bg-muted/40 px-2 py-1.5"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium">
                                  {lead.name || "Unnamed lead"}
                                </p>
                                <p className="truncate text-xs text-muted-foreground">
                                  {lead.instaUsername
                                    ? `@${lead.instaUsername}`
                                    : lead._id}
                                </p>
                              </div>
                              <div className="flex items-center gap-1">
                                <Badge
                                  variant="outline"
                                  className="px-1.5 text-[10px]"
                                >
                                  {lead.validationStatus}
                                </Badge>
                                <Badge
                                  variant={
                                    lead.status === "FINISHED"
                                      ? "default"
                                      : "outline"
                                  }
                                  className={
                                    lead.status === "FINISHED"
                                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                      : "text-muted-foreground"
                                  }
                                >
                                  {lead.status === "FINISHED"
                                    ? "Processed"
                                    : "Not processed"}
                                </Badge>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          No leads in this source yet.
                        </p>
                      )}
                    </CollapsibleContent>
                  </Collapsible>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="flex h-full items-center justify-center p-4 text-sm text-muted-foreground">
            Select a lead to view their details.
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
