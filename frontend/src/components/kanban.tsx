"use client";

import { useMemo, useState } from "react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  useDroppable,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  arrayMove,
  useSortable,
  rectSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import clsx from "clsx";

type Card = {
  id: string;
  title: string;
  description: string;
};

type Column = {
  id: string;
  title: string;
  cards: Card[];
};

const initialColumns: Column[] = [
  { id: "backlog", title: "Backlog", cards: [{ id: "c1", title: "Design project board", description: "Create wireframes and style guide" }] },
  { id: "todo", title: "To Do", cards: [{ id: "c2", title: "Set up repo", description: "Initialize codebase and CI" }] },
  { id: "inprogress", title: "In Progress", cards: [{ id: "c3", title: "Implement DnD", description: "Add drag-drop UX and state management" }] },
  { id: "review", title: "Review", cards: [{ id: "c4", title: "Write tests", description: "Unit and integration coverage" }] },
  { id: "done", title: "Done", cards: [{ id: "c5", title: "Project scaffold", description: "Initialize project structure" }] },
];

const ColumnCard = ({ card, onDelete }: { card: Card; onDelete: (id: string) => void }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: card.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  };

  return (
    <article
      ref={setNodeRef}
      style={style}
      className="rounded-xl bg-white ring-1 ring-slate-200 p-3 shadow-sm mb-3"
      {...attributes}
      {...listeners}
      aria-label={`Card ${card.title}`}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900">{card.title}</h3>
        <button
          type="button"
          onClick={() => onDelete(card.id)}
          className="text-red-500 hover:text-red-700 text-xs"
          aria-label="Delete card"
        >
          ✕
        </button>
      </div>
      <p className="mt-1 text-xs text-slate-600">{card.description}</p>
    </article>
  );
};

const ColumnView = ({
  column,
  onCardDelete,
  onAddCard,
  onTitleChange,
}: {
  column: Column;
  onCardDelete: (columnId: string, cardId: string) => void;
  onAddCard: (columnId: string, title: string, description: string) => void;
  onTitleChange: (columnId: string, newTitle: string) => void;
}) => {
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [editing, setEditing] = useState(false);

  const { setNodeRef: setDroppableRef, isOver } = useDroppable({
    id: `droppable-${column.id}`,
  });

  return (
    <section className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <header className="mb-3 flex items-center justify-between gap-2">
        {editing ? (
          <input
            value={column.title}
            onChange={(e) => onTitleChange(column.id, e.target.value)}
            onBlur={() => setEditing(false)}
            className="w-full rounded-md border border-slate-300 px-2 py-1 text-sm"
          />
        ) : (
          <h2 className="text-sm font-bold text-dark" onDoubleClick={() => setEditing(true)}>
            {column.title}
          </h2>
        )}
        <button
          type="button"
          className="text-xs text-graytext hover:text-slate-800"
          onClick={() => setEditing((state) => !state)}
          aria-label="Rename column"
        >
          Rename
        </button>
      </header>

      <div
        ref={setDroppableRef}
        className={clsx(
          "mb-3 min-h-[180px] overflow-auto scrollbar-hide rounded-md transition-colors",
          isOver && "bg-blue-50 border-2 border-dashed border-blue-300"
        )}
      >
        {column.cards.length > 0 ? (
          <SortableContext items={column.cards.map((c) => c.id)} strategy={verticalListSortingStrategy}>
            {column.cards.map((card) => (
              <ColumnCard key={card.id} card={card} onDelete={(id) => onCardDelete(column.id, id)} />
            ))}
          </SortableContext>
        ) : (
          <div className="flex items-center justify-center h-full text-slate-400 text-sm">
            Drop cards here
          </div>
        )}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!newTitle.trim()) return;
          onAddCard(column.id, newTitle.trim(), newDescription.trim());
          setNewTitle("");
          setNewDescription("");
        }}
        className="mt-auto space-y-2"
      >
        <input
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Card title"
          className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs"
          aria-label="New card title"
          required
        />
        <input
          value={newDescription}
          onChange={(e) => setNewDescription(e.target.value)}
          placeholder="Description"
          className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs"
          aria-label="New card description"
        />
        <button
          type="submit"
          className="w-full rounded-lg bg-secondary px-2 py-1 text-xs font-semibold text-white hover:bg-purple-700"
        >
          Add Card
        </button>
      </form>
    </section>
  );
};

export default function KanbanBoard() {
  const [columns, setColumns] = useState<Column[]>(initialColumns);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const activeCardColumnId = useMemo(() => new Map<string, string>(), []);
  columns.forEach((column) => {
    column.cards.forEach((card) => activeCardColumnId.set(card.id, column.id));
  });

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const sourceColumnId = activeCardColumnId.get(active.id as string);
    let overColumnId = activeCardColumnId.get(over.id as string);

    // Handle dropping over empty column droppable area
    if (!overColumnId && (over.id as string).startsWith('droppable-')) {
      overColumnId = (over.id as string).replace('droppable-', '');
    }

    if (!sourceColumnId || !overColumnId) return;

    setColumns((prev) => {
      const src = prev.find((column) => column.id === sourceColumnId);
      const dst = prev.find((column) => column.id === overColumnId);
      if (!src || !dst) return prev;

      const activeIdx = src.cards.findIndex((item) => item.id === active.id);
      if (activeIdx < 0) return prev;

      if (sourceColumnId === overColumnId) {
        // Reordering within the same column
        const overIndex = dst.cards.findIndex((item) => item.id === over.id);
        if (overIndex < 0) return prev;

        const updatedColumn = {
          ...src,
          cards: arrayMove(src.cards, activeIdx, overIndex),
        };

        return prev.map((column) => (column.id === updatedColumn.id ? updatedColumn : column));
      }

      // Moving between columns
      const moved = src.cards[activeIdx];
      const newSourceCards = src.cards.filter((item) => item.id !== active.id);

      let insertIndex: number;
      if ((over.id as string).startsWith('droppable-')) {
        // Dropping over empty column - add to end
        insertIndex = dst.cards.length;
      } else {
        // Dropping over a specific card
        insertIndex = dst.cards.findIndex((item) => item.id === over.id);
        if (insertIndex < 0) insertIndex = dst.cards.length;
      }

      const newDestinationCards = [...dst.cards];
      newDestinationCards.splice(insertIndex, 0, moved);

      return prev.map((column) => {
        if (column.id === src.id) return { ...column, cards: newSourceCards };
        if (column.id === dst.id) return { ...column, cards: newDestinationCards };
        return column;
      });
    });
  };

  const deleteCard = (columnId: string, cardId: string) => {
    setColumns((prev) => prev.map((col) => (col.id === columnId ? { ...col, cards: col.cards.filter((c) => c.id !== cardId) } : col)));
  };

  const addCard = (columnId: string, title: string, description: string) => {
    setColumns((prev) =>
      prev.map((col) => {
        if (col.id !== columnId) return col;
        const newCard: Card = {
          id: `${columnId}-${Date.now()}`,
          title,
          description,
        };
        return { ...col, cards: [newCard, ...col.cards] };
      }),
    );
  };

  const setColumnTitle = (columnId: string, title: string) => {
    setColumns((prev) => prev.map((col) => (col.id === columnId ? { ...col, title } : col)));
  };

  return (
    <main className="min-h-screen p-4 md:p-8">
      <div className="mb-6 rounded-2xl border border-slate-200 bg-gradient-to-r from-primary via-purple-500 to-accent p-6 text-white shadow-xl">
        <h1 className="text-xl font-extrabold">Kanban Board MVP</h1>
        <p className="mt-2 max-w-2xl text-sm text-white/80">
          Five fixed columns with drag and drop, add/delete cards, and editable column names.
        </p>
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <div className="grid gap-4 md:grid-cols-5">
          {columns.map((column) => (
            <ColumnView
              key={column.id}
              column={column}
              onCardDelete={deleteCard}
              onAddCard={addCard}
              onTitleChange={setColumnTitle}
            />
          ))}
        </div>
      </DndContext>
    </main>
  );
}
