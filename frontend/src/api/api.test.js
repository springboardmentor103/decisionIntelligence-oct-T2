import { describe, expect, it } from "vitest";
import { accountRoles, categoryLabel, statusLabel } from "./index";

describe("api helpers", () => {
    it("turns a category value into a readable label", () => {
        expect(categoryLabel("TECHNOLOGY")).toBe("Technology");
        expect(categoryLabel("SOMETHING_NEW")).toBe("SOMETHING_NEW"); // unknown values are shown as they are
        expect(categoryLabel(undefined)).toBe("Other");
    });

    it("turns a status value into a readable label", () => {
        expect(statusLabel("ACTIVE")).toBe("Active");
        expect(statusLabel("DECIDED")).toBe("Decided");
    });

    it("removes the ROLE_ prefix from account roles", () => {
        expect(accountRoles({ roles: ["ROLE_USER", "ROLE_ADMIN"] })).toEqual(["USER", "ADMIN"]);
        expect(accountRoles(null)).toEqual([]);
    });
});
