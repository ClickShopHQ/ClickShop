import { storeName } from "@lib/runtime-env"
import { getMenus, type MenuItem } from "@lib/content"
import MenuLink from "@modules/content/components/menu-link"
import { listCategories } from "@lib/data/categories";
import { listCollections } from "@lib/data/collections";
import { Text, clx } from "@modules/common/components/ui";

import LocalizedClientLink from "@modules/common/components/localized-client-link";
import ProFooter from "@pro/footer";
import IntegrationSlot from "@modules/custom-integrations/integration-slot";

export default async function Footer() {
  const [{ collections }, productCategories] = await Promise.all([
    listCollections({ fields: "id,handle,title" }),
    listCategories({
      fields:
        "id,name,handle,parent_category_id,category_children.id,category_children.name,category_children.handle",
    }),
  ]);
  // src/content/menus.json "footer" (e.g. imported from Shopify) replaces the "Customer service" links.
  const footerMenu = getMenus().footer;

  return (
    <footer className="border-t border-ui-border-base w-full">
      <div className="content-container flex flex-col w-full">
        <div className="flex flex-col gap-y-6 xsmall:flex-row items-start justify-between py-40">
          <div>
            <LocalizedClientLink
              href="/"
              className="txt-compact-xlarge-plus text-ui-fg-subtle hover:text-ui-fg-base uppercase"
            >
              {storeName()}
            </LocalizedClientLink>
          </div>
          <div className="text-small-regular gap-10 md:gap-x-16 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4">
            {productCategories && productCategories?.length > 0 && (
              <div className="flex flex-col gap-y-2">
                <span className="txt-small-plus txt-ui-fg-base">
                  Categories
                </span>
                <ul
                  className="grid grid-cols-1 gap-2"
                  data-testid="footer-categories"
                >
                  {productCategories?.slice(0, 6).map((c) => {
                    if (c.parent_category_id) {
                      return;
                    }

                    const children =
                      c.category_children?.map((child) => ({
                        name: child.name,
                        handle: child.handle,
                        id: child.id,
                      })) || null;

                    return (
                      <li
                        className="flex flex-col gap-2 text-ui-fg-subtle txt-small"
                        key={c.id}
                      >
                        <LocalizedClientLink
                          className={clx(
                            "hover:text-ui-fg-base",
                            children && "txt-small-plus"
                          )}
                          href={`/categories/${c.handle}`}
                          data-testid="category-link"
                        >
                          {c.name}
                        </LocalizedClientLink>
                        {children && (
                          <ul className="grid grid-cols-1 ml-3 gap-2">
                            {children &&
                              children.map((child) => (
                                <li key={child.id}>
                                  <LocalizedClientLink
                                    className="hover:text-ui-fg-base"
                                    href={`/categories/${child.handle}`}
                                    data-testid="category-link"
                                  >
                                    {child.name}
                                  </LocalizedClientLink>
                                </li>
                              ))}
                          </ul>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            {collections && collections.length > 0 && (
              <div className="flex flex-col gap-y-2">
                <span className="txt-small-plus txt-ui-fg-base">
                  Collections
                </span>
                <ul
                  className={clx(
                    "grid grid-cols-1 gap-2 text-ui-fg-subtle txt-small",
                    {
                      "grid-cols-2": (collections?.length || 0) > 3,
                    }
                  )}
                >
                  {collections?.slice(0, 6).map((c) => (
                    <li key={c.id}>
                      <LocalizedClientLink
                        className="hover:text-ui-fg-base"
                        href={`/collections/${c.handle}`}
                      >
                        {c.title}
                      </LocalizedClientLink>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {footerMenu ? (
              <FooterMenu items={footerMenu} />
            ) : (
              <div className="flex flex-col gap-y-2">
                <span className="txt-small-plus txt-ui-fg-base">
                  Customer service
                </span>
                <ul className="grid grid-cols-1 gap-y-2 text-ui-fg-subtle txt-small">
                  <li>
                    <LocalizedClientLink
                      className="hover:text-ui-fg-base"
                      href="/shipping"
                    >
                      Shipping information
                    </LocalizedClientLink>
                  </li>
                  <li>
                    <LocalizedClientLink
                      className="hover:text-ui-fg-base"
                      href="/returns"
                    >
                      Return policy
                    </LocalizedClientLink>
                  </li>
                  <li>
                    <LocalizedClientLink
                      className="hover:text-ui-fg-base"
                      href="/terms"
                    >
                      Terms of service
                    </LocalizedClientLink>
                  </li>
                  <li>
                    <LocalizedClientLink
                      className="hover:text-ui-fg-base"
                      href="/privacy"
                    >
                      Privacy policy
                    </LocalizedClientLink>
                  </li>
                  <li>
                    <LocalizedClientLink
                      className="hover:text-ui-fg-base"
                      href="/contact"
                    >
                      Contact
                    </LocalizedClientLink>
                  </li>
                  <li>
                    <LocalizedClientLink
                      className="hover:text-ui-fg-base"
                      href="/search"
                    >
                      Search
                    </LocalizedClientLink>
                  </li>
                </ul>
              </div>
            )}
          </div>
        </div>
        <ProFooter />
        {/* custom integrations: a footer row (src/integrations, AGENTS.md) */}
        <IntegrationSlot name="footer" />
        <div className="flex w-full mb-16 justify-between text-ui-fg-muted">
          <Text className="txt-compact-small">
            © {new Date().getFullYear()} {storeName()}. All rights reserved.
          </Text>
        </div>
      </div>
    </footer>
  );
}

const FooterColumn = ({
  title,
  items,
}: {
  title: string;
  items: MenuItem[];
}) => (
  <div className="flex flex-col gap-y-2" data-testid="footer-menu-column">
    <span className="txt-small-plus txt-ui-fg-base" dir="auto">
      {title}
    </span>
    <ul className="grid grid-cols-1 gap-y-2 text-ui-fg-subtle txt-small">
      {items.map((item, i) => (
        <li key={`${item.url}-${i}`} dir="auto">
          <MenuLink className="hover:text-ui-fg-base" url={item.url}>
            {item.title}
          </MenuLink>
        </li>
      ))}
    </ul>
  </div>
);

/** Links without sub-items share one column; a link WITH sub-items becomes its own column, titled by it. */
const FooterMenu = ({ items }: { items: MenuItem[] }) => {
  const flat = items.filter((item) => !item.items?.length);
  const groups = items.filter((item) => item.items?.length);
  return (
    <>
      {flat.length > 0 && <FooterColumn title="Information" items={flat} />}
      {groups.map((group, i) => (
        <FooterColumn
          key={`${group.url}-${i}`}
          title={group.title}
          items={group.items ?? []}
        />
      ))}
    </>
  );
};
