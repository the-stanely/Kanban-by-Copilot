import { render, screen, fireEvent } from "@testing-library/react";
import KanbanBoard from "@/components/kanban";

test("renders all five columns with initial cards", () => {
  render(<KanbanBoard />);
  expect(screen.getByText(/Backlog/i)).toBeInTheDocument();
  expect(screen.getByText(/To Do/i)).toBeInTheDocument();
  expect(screen.getByText(/In Progress/i)).toBeInTheDocument();
  expect(screen.getByText(/Review/i)).toBeInTheDocument();
  expect(screen.getByText(/Done/i)).toBeInTheDocument();

  expect(screen.getByText(/Design project board/i)).toBeInTheDocument();
});

test("can add a new card", () => {
  render(<KanbanBoard />);

  const titleInput = screen.getAllByPlaceholderText(/Card title/i)[0];
  const descInput = screen.getAllByPlaceholderText(/Description/i)[0];
  const addButton = screen.getAllByRole("button", { name: /Add Card/i })[0];

  fireEvent.change(titleInput, { target: { value: "New Test Card" } });
  fireEvent.change(descInput, { target: { value: "Some details" } });
  fireEvent.click(addButton);

  expect(screen.getByText(/New Test Card/i)).toBeInTheDocument();
});
