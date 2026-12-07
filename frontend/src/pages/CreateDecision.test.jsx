import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import CreateDecision from "./CreateDecision";

// The page needs the sidebar layout and the backend; replace both with simple stand-ins.
vi.mock("../components/WorkspaceLayout", () => ({ default: ({ children }) => <div>{children}</div> }));
vi.mock("../api", async (importOriginal) => {
    const actual = await importOriginal();
    return {
        ...actual,
        communityApi: { list: vi.fn().mockResolvedValue([{ id: "c1", name: "College Tech Group", myRole: "ADMIN" }]) },
        decisionApi: { create: vi.fn(), addOption: vi.fn(), setStatus: vi.fn() },
    };
});

const setup = () =>
    render(
        <MemoryRouter>
            <CreateDecision />
        </MemoryRouter>
    );

describe("CreateDecision", () => {
    it("asks for a title before saving", async () => {
        setup();
        await userEvent.click(screen.getByRole("button", { name: "Create and publish" }));
        expect(screen.getByText("Please enter a decision title.")).toBeInTheDocument();
    });

    it("asks for two options", async () => {
        setup();
        await userEvent.type(screen.getByPlaceholderText("e.g. Which laptop should I buy?"), "Which laptop?");
        await userEvent.type(screen.getByPlaceholderText("Option 1"), "Laptop A");
        await userEvent.click(screen.getByRole("button", { name: "Create and publish" }));
        expect(screen.getByText("Please add at least two options.")).toBeInTheDocument();
    });

    it("lists joined communities and requires a choice when sharing with a community", async () => {
        setup();
        await userEvent.type(screen.getByPlaceholderText("e.g. Which laptop should I buy?"), "Which laptop?");
        await userEvent.type(screen.getByPlaceholderText("Option 1"), "Laptop A");
        await userEvent.type(screen.getByPlaceholderText("Option 2"), "Laptop B");

        await userEvent.click(screen.getByRole("button", { name: /^Community/ }));
        expect(await screen.findByRole("option", { name: "College Tech Group" })).toBeInTheDocument();

        await userEvent.click(screen.getByRole("button", { name: "Create and publish" }));
        expect(screen.getByText("Please choose a community to share with.")).toBeInTheDocument();
    });
});
