from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.enum.section import WD_SECTION
from docx.enum.style import WD_STYLE_TYPE
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.enum.text import WD_BREAK
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch
import os

OUT=os.path.dirname(os.path.abspath(__file__))

def shade(cell, fill):
    tcPr=cell._tc.get_or_add_tcPr(); shd=OxmlElement('w:shd'); shd.set(qn('w:fill'),fill); tcPr.append(shd)

def set_cell_text(cell,text,bold=False,color=None,size=9):
    cell.text=''
    p=cell.paragraphs[0]; p.paragraph_format.space_after=Pt(0)
    r=p.add_run(str(text)); r.bold=bold; r.font.size=Pt(size)
    if color:r.font.color.rgb=RGBColor(*color)
    cell.vertical_alignment=WD_CELL_VERTICAL_ALIGNMENT.CENTER

def setup(doc,title,subtitle,doc_id):
    sec=doc.sections[0]; sec.top_margin=Inches(.7); sec.bottom_margin=Inches(.65); sec.left_margin=Inches(.75); sec.right_margin=Inches(.75)
    styles=doc.styles
    styles['Normal'].font.name='Aptos'; styles['Normal'].font.size=Pt(10)
    styles['Title'].font.name='Aptos Display'; styles['Title'].font.size=Pt(28); styles['Title'].font.bold=True
    for i,size in [(1,20),(2,15),(3,12)]:
        styles[f'Heading {i}'].font.name='Aptos Display'; styles[f'Heading {i}'].font.bold=True
        styles[f'Heading {i}'].font.color.rgb=RGBColor(8,115,207); styles[f'Heading {i}'].font.size=Pt(size)
    header=sec.header.paragraphs[0]; header.text=f'MARKETLY  |  {doc_id}'
    header.runs[0].font.size=Pt(8); header.runs[0].font.bold=True; header.runs[0].font.color.rgb=RGBColor(8,115,207)
    footer=sec.footer.paragraphs[0]; footer.alignment=WD_ALIGN_PARAGRAPH.CENTER
    run=footer.add_run(f'{title}  •  Academic Conceptual Analysis  |  Page ')
    fld=OxmlElement('w:fldSimple'); fld.set(qn('w:instr'),'PAGE'); footer._p.append(fld)

def cover(doc,title,subtitle,doc_id):
    p=doc.add_paragraph(); p.alignment=WD_ALIGN_PARAGRAPH.CENTER
    r=p.add_run('MARKETLY'); r.bold=True; r.font.size=Pt(15); r.font.color.rgb=RGBColor(8,115,207)
    doc.add_paragraph()
    p=doc.add_paragraph(); p.style='Title'; p.alignment=WD_ALIGN_PARAGRAPH.CENTER
    p.add_run(title)
    p=doc.add_paragraph(); p.alignment=WD_ALIGN_PARAGRAPH.CENTER
    r=p.add_run(subtitle); r.font.size=Pt(15); r.font.color.rgb=RGBColor(76,84,94)
    doc.add_paragraph()
    table=doc.add_table(rows=7,cols=2); table.alignment=WD_TABLE_ALIGNMENT.CENTER
    rows=[('System','Marketly e-commerce re-engineering prototype'),('Specification ID',doc_id),('Document type','Software Engineering — Conceptual and Implementation View'),('Version','1.0'),('Prepared for','University Software Engineering / Re-engineering Assignment'),('Model basis','Public-facing retail features and supplied academic materials'),('Authority','No private Walmart architecture or production API is represented')]
    for i,(a,b) in enumerate(rows):
        set_cell_text(table.cell(i,0),a,True,(255,255,255),9); shade(table.cell(i,0),'0873CF')
        set_cell_text(table.cell(i,1),b,False,None,9)
    doc.add_paragraph('Prepared: 13 December 2026').alignment=WD_ALIGN_PARAGRAPH.CENTER
    doc.add_page_break()

def contents(doc,items):
    doc.add_heading('Table of Contents',1)
    for i,name in enumerate(items,1): doc.add_paragraph(f'{i}. {name}',style='List Number')
    doc.add_page_break()

def table(doc,headers,rows,widths=None):
    t=doc.add_table(rows=1,cols=len(headers)); t.style='Table Grid'; t.alignment=WD_TABLE_ALIGNMENT.CENTER
    for j,h in enumerate(headers): set_cell_text(t.rows[0].cells[j],h,True,(255,255,255),8); shade(t.rows[0].cells[j],'0873CF')
    for i,row in enumerate(rows):
        cells=t.add_row().cells
        padded=tuple(row)+(('',)*len(headers))
        for j,v in enumerate(padded[:len(headers)]): set_cell_text(cells[j],v,bold=False,size=8)
        if i%2==1:
            for c in cells: shade(c,'EEF4FA')
    if widths:
        for row in t.rows:
            for j,w in enumerate(widths): row.cells[j].width=Inches(w)
    doc.add_paragraph()
    return t

def para(doc,text,bold_prefix=None):
    p=doc.add_paragraph()
    if bold_prefix and text.startswith(bold_prefix):
        p.add_run(bold_prefix).bold=True; p.add_run(text[len(bold_prefix):])
    else:p.add_run(text)
    return p

def uml_state(name,states,transitions,filename):
    fig,ax=plt.subplots(figsize=(11,5.8)); ax.set_xlim(0,11); ax.set_ylim(0,6); ax.axis('off')
    positions={s:(i%3*3.7+1.2,4.8-(i//3)*2.2) for i,s in enumerate(states)}
    ax.add_patch(FancyBboxPatch((.15,5.55),.35,.35,boxstyle='circle,pad=.05',fc='black',ec='black'))
    for s,(x,y) in positions.items():
        ax.add_patch(FancyBboxPatch((x,y),2.6,.72,boxstyle='round,pad=.12',fc='#EEF4FA',ec='#0873CF',lw=1.5))
        ax.text(x+1.3,y+.36,s,ha='center',va='center',fontsize=9,fontweight='bold')
    for a,b,label in transitions:
        if a in positions and b in positions:
            x1,y1=positions[a]; x2,y2=positions[b]
            ax.add_patch(FancyArrowPatch((x1+1.3,y1),(x2+1.3,y2),arrowstyle='-|>',mutation_scale=12,color='#4A5A67',lw=1.2,connectionstyle='arc3,rad=.12'))
            ax.text((x1+x2+2.6)/2,(y1+y2+.72)/2,label,ha='center',va='center',fontsize=7,bbox=dict(fc='white',ec='none',pad=.5))
    ax.text(.1,.05,name,fontsize=10,color='#0873CF',fontweight='bold')
    plt.tight_layout(); plt.savefig(filename,dpi=180,bbox_inches='tight'); plt.close(fig)

def component_diagram(filename):
    fig,ax=plt.subplots(figsize=(11,7)); ax.set_xlim(0,11); ax.set_ylim(0,7); ax.axis('off')
    boxes=[(1,5.2,2.3,.8,'Presentation\nReact Components'),(4.4,5.2,2.3,.8,'State & API\nService Layer'),(7.8,5.2,2.3,.8,'Database\nMongoDB'),(1,3.2,2.3,.8,'Catalog & Search'),(4.4,3.2,2.3,.8,'Express API'),(7.8,3.2,2.3,.8,'Payment / Fulfillment'),(2.7,1.2,2.3,.8,'Cart & Wishlist'),(5.8,1.2,2.3,.8,'Order & Tracking')]
    for x,y,w,h,t in boxes:
        ax.add_patch(FancyBboxPatch((x,y),w,h,boxstyle='round,pad=.08',fc='#EEF4FA',ec='#0873CF',lw=1.5)); ax.text(x+w/2,y+h/2,t,ha='center',va='center',fontsize=9,fontweight='bold')
    for a,b in [(0,1),(1,2),(1,3),(1,4),(4,5),(4,6),(3,6),(5,7)]:
        x1,y1,w1,h1,_=boxes[a]; x2,y2,w2,h2,_=boxes[b]
        ax.add_patch(FancyArrowPatch((x1+w1/2,y1),(x2+w2/2,y2+h2),arrowstyle='<|-|>',mutation_scale=10,color='#607284'))
    ax.text(.1,.05,'Conceptual component composition — not a Walmart proprietary architecture',fontsize=9,color='#607284')
    plt.tight_layout(); plt.savefig(filename,dpi=180,bbox_inches='tight'); plt.close(fig)

def add_caption(doc,text):
    p=doc.add_paragraph(); p.alignment=WD_ALIGN_PARAGRAPH.CENTER
    r=p.add_run(text); r.italic=True; r.font.size=Pt(9); r.font.color.rgb=RGBColor(96,114,132)

def doc_header(doc,title):
    doc.add_heading(title,1)

# API data
api_rows=[
('Authentication','POST','/api/auth/register','Create account','name,email,password','201 user and JWT','Guest → Authenticated'),
('Authentication','POST','/api/auth/login','Create session','email,password','200 token and user','Signed Out → Authenticated'),
('Catalog','GET','/api/products','Search and filter','q,category,sort','200 product list','Searching → Results'),
('Catalog','GET','/api/products/{id}','Get product','productId','200 product','Results → Product Detail'),
('Inventory','GET','/api/products/{id}','Check stock','productId','200 stock and availability','Available / Unavailable'),
('Cart','GET','/api/cart','Read cart','Bearer token','200 cart items','Cart Active'),
('Cart','POST','/api/cart/items','Add item','productId,quantity','201/409 cart or conflict','Updating → Active'),
('Cart','PATCH','/api/cart/items/{id}','Update quantity','quantity','200 cart','Updating → Active'),
('Wishlist','POST','/api/wishlist/{id}','Save item','productId','201 wishlist','Saved'),
('Checkout','POST','/api/checkout/validate','Validate checkout','cart context,address','200/400 ready or blocked','Validating'),
('Payment','POST','/api/checkout/submit','Submit test payment','address,fulfillment,payment','201 order or 409 conflict','Processing → Confirmed'),
('Orders','GET','/api/orders','List orders','Bearer token','200 order list','Order History'),
('Orders','POST','/api/orders/{id}/cancel','Cancel order','orderId','200/409 cancelled or blocked','Confirmed → Cancelled'),
('Fulfillment','GET','/api/orders/{id}','Read tracking','orderId','200 status and events','Tracking'),
('Notifications','POST','/api/notifications','Queue notification','message','201 queued','Notification Sent'),
]

module_rows=[
('Homepage / Navigation','Browsing / Loading','Page request, location change','Initialize shell and location'),
('Departments','Landing / Loaded','Department selected','Load category collection'),
('Grocery','Landing / Shopping','Category or search selected','Load groceries and fulfillment context'),
('Rollbacks & More','Loading / Offers / Empty','Offer list requested','Load active promotions'),
('Pharmacy','Landing / Restricted / Error','Feature opened','Check availability and eligibility'),
('Holiday Shop','Seasonal Landing / Collection','Season selected','Load themed collection'),
('Get It Fast','Checking / Eligible / Not Eligible','Address and inventory checked','Show eligible options'),
('Gifting','Gift List / Selection','Gift action','Load gifts or create gift list'),
('Toys','Browsing / Results','Category/filter','Load toy catalog'),
('Meals Made Easy','Collection / Recipes','Meal collection opened','Load meal and grocery products'),
('Household / Fashion / Beauty / Home / Personal Care','Department / Results','Department/filter','Load department catalog'),
('Tech / Wellness / Auto / Baby / Pets','Department / Results','Department/filter','Load specialist catalog'),
('Only at Marketly','Brand Landing / Results','Brand tile selected','Load exclusive brand collection'),
('Search and Filtering','Idle / Searching / Results / Empty','Query/filter/sort','Run catalog query'),
('Product Details','Loading / Displayed / Unavailable','Product selected','Load price, content and stock'),
('Cart','Empty / Active / Updating','Add/remove/quantity','Recalculate totals and inventory'),
('Wishlist and Reorder','Saved / Reorderable','Save or reorder action','Persist selection or add eligible item'),
('Authentication','Signed Out / Authenticating / Authenticated / Expired','Login/register/logout','Verify identity and issue session'),
('Checkout','Review / Validating / Blocked / Ready','Checkout or detail change','Validate cart, address and fulfillment'),
('Payment','Idle / Processing / Declined / Authorized','Submit test payment','Authorize and reconcile attempt'),
('Order Management','Pending / Confirmed / Fulfillment / Cancelled','Submit or update order','Persist state and state history'),
('Delivery / Pickup / Tracking','Options / Ready / Shipped / Completed','Fulfillment update','Publish status and tracking'),
('Support / Feedback','Idle / Submitted / Failed','Feedback submitted','Validate and queue response'),
]

states=[
('S0','Browsing / Home','Homepage initialized'),
('S1','Searching','Catalog request pending'),
('S2','Results Displayed','Matching products available'),
('S3','Empty Results','No matching products'),
('S4','Product Detail','Selected product loaded'),
('S5','Cart Empty','No cart items'),
('S6','Cart Active','One or more items'),
('S7','Cart Updating','Cart mutation pending'),
('S8','Checkout Review','Address and fulfillment reviewed'),
('S9','Checkout Validating','Availability and totals checked'),
('S10','Checkout Blocked','Validation failure'),
('S11','Payment Processing','Test authorization pending'),
('S12','Payment Failed','Declined, timeout or error'),
('S13','Order Confirmed','Order created successfully'),
('S14','Order In Fulfillment','Order being prepared'),
('S15','Shipped / Out for Delivery','Carrier or driver in progress'),
('S16','Ready for Pickup','Store has reported ready'),
('S17','Completed','Delivered or collected'),
('S18','Cancelled','Cancellation accepted'),
('S19','Session Expired','Protected session invalid'),
('S20','Feature Unavailable','Feature or API unavailable'),
]

transitions=[
('S0','S1','SUBMIT_SEARCH [query valid] / GET products'),('S1','S2','200 [items > 0] / render results'),('S1','S3','200 [items = 0] / render empty'),
('S1','S20','timeout or 5xx / retry available'),('S2','S4','SELECT_PRODUCT / GET product'),
('S4','S7','ADD_TO_CART [available, quantity > 0]'),('S7','S6','cart update 200 [items remain]'),('S7','S5','cart update 200 [no items]'),
('S6','S7','CHANGE_QUANTITY or REMOVE'),('S6','S8','CHECKOUT [cart not empty]'),('S8','S9','CHANGE_ADDRESS / SUBMIT'),
('S9','S11','[all valid] / authorize'),('S9','S10','[stock/address/price invalid]'),('S10','S9','CORRECT [valid input]'),
('S11','S13','authorized / create order'),('S11','S12','declined or timeout'),('S12','S11','RETRY [status reconciled]'),
('S13','S14','order accepted'),('S14','S15','shipped'),('S14','S16','ready for pickup'),('S15','S17','delivered'),('S16','S17','collected'),
('S13','S18','CANCEL [eligible]'),('S19','S0','SIGN_IN [accepted]'),('S20','S0','RETRY or navigate'),
]

sst_rows=[
('S0','Visitor submits non-empty search','Query valid','Validate and GET /api/products','S1'),
('S1','Products returned','Result count > 0','Render products, filters and sorting','S2'),
('S1','No products returned','Result count = 0','Render empty state','S3'),
('S2','Visitor applies filter','Filter values valid','Refresh catalog query','S1'),
('S2','Visitor selects product','Product ID valid','Load product detail','S4'),
('S4','Add to cart','Stock > 0 and quantity 1–99','POST /api/cart/items','S7'),
('S7','Cart mutation succeeds','Line count > 0','Recalculate totals','S6'),
('S7','Cart becomes empty','Line count = 0','Show empty cart','S5'),
('S6','Checkout selected','Cart not empty','POST validation context','S8'),
('S8','Address/fulfillment changed','Required fields supplied','Validate again','S9'),
('S9','All checks pass','Stock, price, address and fulfillment valid','Enter payment processing','S11'),
('S9','Any check fails','At least one mismatch','Block affected fields/items','S10'),
('S10','Customer corrects details','Updated details valid','Revalidate','S9'),
('S11','Test authorization approved','Approved response','Create order exactly once','S13'),
('S11','Authorization declined','Declined response','Do not create order','S12'),
('S11','Authorization times out','No final status','Status lookup before retry','S12'),
('S12','Customer retries','Prior status reconciled','Start new attempt','S11'),
('S13','Fulfillment accepts','Order record exists','Enter processing','S14'),
('S14','Pickup ready','Fulfillment = pickup','Publish ready state','S16'),
('S14','Shipment dispatched','Fulfillment = delivery/shipping','Publish tracking','S15'),
('S15','Delivery confirmed','Carrier event received','Mark completed','S17'),
('S16','Collection confirmed','Store event received','Mark completed','S17'),
('S13/S14','Cancellation requested','Policy permits cancellation','Cancel and start refund if required','S18'),
('S15/S16','Cancellation requested','Already dispatched or picked','Keep state; offer support/return','Same state'),
('Any protected state','Token expires','Session invalid','Request sign-in','S19'),
('S19','Sign-in succeeds','Credentials accepted','Restore authorized context','Previous state'),
('S20','Retry succeeds','Service healthy','Repeat prior operation','Previous state'),
]

exception_rows=[
('EX-001','Internet connection lost','Any active UI state','Network error','Cache safe state; show reconnect/retry','Safe previous state'),
('EX-002','Catalog API fails','S1 Searching','5xx or timeout','Display recoverable error','S20'),
('EX-003','Product unavailable','S4/S9','Stock = 0','Disable purchase; show alternatives','S4 or S10'),
('EX-004','Invalid credentials','Authentication','Credentials invalid','Keep signed out; show field error','Signed Out'),
('EX-005','Payment declined','S11','Provider declined','Do not create order','S12'),
('EX-006','Payment timeout','S11','No final status','Status lookup and reconcile','S12'),
('EX-007','Authentication expires','Protected state','401 or token invalid','Prompt sign-in','S19'),
('EX-008','Delivery unavailable','S8/S9','Address outside service area','Offer pickup/shipping or correction','S10'),
('EX-009','Inventory changes','S9','Stock differs from cart','Refresh cart and request choice','S10'),
('EX-010','Duplicate request','Submit/cancel','Matching idempotency key','Return existing transaction','Same final state'),
('EX-011','Order cancellation','S13/S14','Stage not eligible','Explain policy or return path','S18 or current state'),
]

# Generate UML assets
os.makedirs(os.path.join(OUT,'diagrams'),exist_ok=True)
component_diagram(os.path.join(OUT,'diagrams','component_composition.png'))
uml_state('Authentication state machine',
          ['Signed Out','Authenticating','Authenticated','Session Expired'],
          [('Signed Out','Authenticating','LOGIN'),('Authenticating','Authenticated','credentials valid'),('Authenticated','Session Expired','401 / timeout'),('Session Expired','Authenticating','SIGN_IN'),('Authenticated','Signed Out','LOGOUT')],
          os.path.join(OUT,'diagrams','authentication.png'))
uml_state('Search and selection',
          ['Home','Searching','Results','Empty','Product Detail','Unavailable'],
          [('Home','Searching','SUBMIT'),('Searching','Results','200 [items > 0]'),('Searching','Empty','200 [0]'),('Results','Product Detail','SELECT'),('Product Detail','Unavailable','stock = 0')],
          os.path.join(OUT,'diagrams','search.png'))
uml_state('Shopping cart',
          ['Cart Empty','Cart Active','Updating','Cart Blocked'],
          [('Cart Empty','Updating','ADD'),('Updating','Cart Active','item remains'),('Updating','Cart Empty','item removed'),('Cart Active','Updating','CHANGE'),('Updating','Cart Blocked','conflict')],
          os.path.join(OUT,'diagrams','cart.png'))
uml_state('Checkout and payment',
          ['Review','Validating','Blocked','Processing','Failed','Confirmed'],
          [('Review','Validating','SUBMIT'),('Validating','Processing','[valid]'),('Validating','Blocked','[invalid]'),('Blocked','Validating','CORRECT'),('Processing','Confirmed','approved'),('Processing','Failed','declined')],
          os.path.join(OUT,'diagrams','checkout.png'))
uml_state('Order processing',
          ['Confirmed','Fulfillment','Shipped','Ready Pickup','Completed','Cancelled'],
          [('Confirmed','Fulfillment','accepted'),('Fulfillment','Shipped','dispatched'),('Fulfillment','Ready Pickup','ready'),('Shipped','Completed','delivered'),('Ready Pickup','Completed','collected'),('Confirmed','Cancelled','cancel accepted')],
          os.path.join(OUT,'diagrams','order.png'))
uml_state('Delivery and pickup',
          ['Review','Validating','Options','Ready Pickup','Shipped','Completed','Unavailable'],
          [('Review','Validating','SELECT'),('Validating','Options','eligible'),('Validating','Unavailable','not eligible'),('Options','Ready Pickup','pickup selected'),('Options','Shipped','delivery selected'),('Shipped','Completed','delivered')],
          os.path.join(OUT,'diagrams','fulfillment.png'))

# Comprehensive document
doc=Document(); setup(doc,'Walmart.com Software Requirements & Design Documentation','Comprehensive Operational, Functional and State Specification','WALMART-WRSD-001')
cover(doc,'Walmart.com','Software Requirements, Operational Specifications, Use Cases, Diagrams and Testing Documentation','WALMART-WRSD-001')
contents(doc,['Introduction and Purpose','System Overview and Scope','External Actors','Website Modules','Functional Requirements','Non-Functional Requirements','Operational Specification','Use Case Model','Sequence and Activity Diagrams','System Architecture','Conceptual Data Model','Business Rules','Error Handling','Test Plan','Traceability','Navigation Hierarchy','Conclusion'])
doc.add_heading('1. Introduction and Purpose',1)
para(doc,'This document is an academic re-engineering specification for a retail shopping experience based on public-facing features and the supplied source documents. It describes observable behavior, proposed interfaces and a runnable Marketly prototype. It does not claim to reproduce Walmart private software, source code or production APIs.')
doc.add_heading('2. System Overview and Scope',1)
para(doc,'The system allows customers to browse departments, search products, review details, save items, manage a cart, select fulfillment, make a test payment and track a confirmed order.')
table(doc,['In scope','Out of scope'],[('Customer-facing catalog and shopping workflows','Private Walmart employee, pharmacy or warehouse systems'),('Checkout, test payment and order tracking','Publicly unverified recommendation or pricing algorithms'),('Conceptual UML, API and component design','Real production credentials or protected patient data')])
doc.add_heading('3. External Actors',1)
table(doc,['Actor','Role'],[('Guest','Browses and shops before authentication'),('Registered customer','Manages account, wishlist, cart and orders'),('Payment provider','Approves or declines test authorization'),('Fulfillment service','Provides pickup, delivery and tracking'),('Administrator','Manages catalog, inventory and orders')])
doc.add_heading('4. Website Modules',1)
table(doc,['Module','Internal states','Typical transition'],module_rows,[2.05,2.45,2.6])
doc.add_heading('5. Functional Requirements',1)
fr=[(f'FR-{i:03}',m,r) for i,(m,r) in enumerate([('Homepage','Display primary navigation and promotional content'),('Location','Update shopping location and availability context'),('Search','Submit query and display matching or empty results'),('Departments','Browse all department and category destinations'),('Cart','Add, remove and update quantities'),('Wishlist','Save and revisit items'),('Checkout','Collect address, fulfillment and test payment'),('Orders','Confirm, list and cancel eligible orders')],1)]
table(doc,['ID','Module','Requirement'],fr,[.8,1.8,4.5])
doc.add_heading('6. Non-Functional Requirements',1)
table(doc,['Quality','Requirement'],[('Performance','Search and page interactions respond promptly with loading feedback'),('Security','Protect tokens and sensitive fields; never expose private keys'),('Reliability','Use idempotency keys to prevent duplicate orders'),('Availability','Surface retry and fallback behavior'),('Accessibility','Keyboard navigation, labels and readable contrast'),('Scalability','Stateless API handlers and catalog pagination'),('Maintainability','Reusable React components and service-oriented Express routes')],[1.3,5.8])
doc.add_heading('7. Operational Specification Template',1)
para(doc,'An operational scenario records an actor objective, trigger, preconditions, main flow, alternative flow and postcondition.')
table(doc,['OST Field','Description'],[('OST ID','Unique identifier'),('User objective','Goal of the external actor'),('Scenario objective','Successful state outcome'),('Actors','Customer and supporting services'),('Trigger','Event that starts the scenario'),('Main/alternative/exception flow','Normal, valid variation and recovery paths'),('Postcondition','State after completion')])
doc.add_heading('8. Use Case Model',1)
table(doc,['Use case','Actor','Success outcome'],[('UC-001 Search','Guest/customer','Results or no-results state'),('UC-002 View product','Guest/customer','Product details and availability'),('UC-003 Manage cart','Guest/customer','Cart totals and items updated'),('UC-004 Sign in','Registered customer','Authenticated session'),('UC-005 Checkout','Customer','Validated checkout'),('UC-006 Test payment','Customer','Order confirmed once'),('UC-007 Track order','Registered customer','Current fulfillment status'),('UC-008 Cancel','Registered customer','Eligible order cancelled')],[1.8,2.0,3.4])
doc.add_heading('9. Sequence and Activity Diagrams',1)
para(doc,'The sequence is: React UI → Express API → catalog/cart/checkout service → test payment adapter → order and fulfillment state → UI confirmation.')
doc.add_picture(os.path.join(OUT,'diagrams','checkout.png'),width=Inches(7.1)); add_caption(doc,'Figure 9-1. Checkout and payment state sequence')
doc.add_heading('10. System Architecture',1)
table(doc,['Layer','Responsibilities'],[('Presentation','React routes, reusable components, accessible forms'),('Application','Express REST controllers and validation'),('Domain','Catalog, cart, checkout, payment, order and fulfillment rules'),('Data','MongoDB models when configured; memory fallback for demonstration'),('External','Test payment and fulfillment adapters')])
doc.add_heading('11. Conceptual Data Model',1)
table(doc,['Entity','Key attributes','Relationships'],[('Customer','id,name,email,passwordHash','1 active cart, many orders, many saved items'),('Product','id,name,price,category,stock','Many cart/order items'),('CartItem','productId,quantity','One cart, one product'),('Order','id,status,total,fulfillment','Many items and status events'),('PaymentAttempt','id,status,providerReference','One order, retry-safe'),('Fulfillment','method,address,status','One order')])
doc.add_heading('12. Business Rules',1)
for x in ['BR-001 Quantity must be from 1 to 99.','BR-002 Only available products may be added.','BR-003 Checkout requires a non-empty cart and valid address.','BR-004 Test payment must be reconciled before confirmation.','BR-005 Duplicate submissions use an idempotency key.','BR-006 Cancelled or delivered orders cannot be cancelled again.','BR-007 Pharmacy and fast fulfillment are eligibility-dependent.','BR-008 Cart totals and tax are recalculated server-side.']:
    doc.add_paragraph(x,style='List Bullet')
doc.add_heading('13. Error and Exception Handling',1)
table(doc,['ID','Situation','State','Event','System action','Recovery'],exception_rows[:5],[.55,1.35,1.15,1.25,2.25,1.15])
doc.add_heading('14. Test Plan and Key Test Cases',1)
table(doc,['Test','Scenario','Expected result'],[('TC-001','Load homepage','Navigation and catalog render'),('TC-002','Search “milk”','Matching grocery results'),('TC-003','Empty search','Safe no-results behavior'),('TC-004','Add/remove cart item','Totals and badge update'),('TC-005','Register and sign in','JWT issued and account state restored'),('TC-006','Submit valid checkout','Order created once'),('TC-007','Cancel confirmed order','Status becomes Cancelled'),('TC-008','Call API without token','401 Authentication required')])
doc.add_heading('15. Traceability Matrix',1)
table(doc,['Requirement','Use case','Test'],[('FR-001 Homepage','UC-001','TC-001'),('FR-003 Search','UC-001','TC-002, TC-003'),('FR-020 Cart','UC-003','TC-004'),('FR-025 Account','UC-004','TC-005'),('FR-021/022 Checkout','UC-005/006','TC-006'),('FR-023 Orders','UC-007/008','TC-007, TC-008')])
doc.add_heading('16. Navigation Hierarchy',1)
para(doc,'Home → Departments → Category → Search/Filters → Product Detail → Cart → Checkout → Test Payment → Confirmation → Order Tracking.')
doc.add_heading('17. Conclusion',1)
para(doc,'The repository provides a runnable, original-branded conceptual implementation and documentation. It demonstrates browsing, authentication, cart, wishlist, checkout, test payment, order and cancellation workflows without representing private Walmart services.')
doc.save(os.path.join(OUT,'Walmart_Comprehensive_System_Documentation.docx'))

# FST document
doc=Document(); setup(doc,'Walmart.com Functional Specification','Class Model and External Interface','FST-WMT-001')
cover(doc,'Walmart.com','Functional Specification Template — Class Diagram, Modules and External Interface','FST-WMT-001')
contents(doc,['Purpose and Scope','System Boundary','Functional Modules','Conceptual Class Structure','External Operations','Module-to-Class Mapping','Business Rules','Assumptions','Conclusion'])
doc.add_heading('1. Purpose and Scope',1); para(doc,'This FST specifies the externally visible market-shopping behavior and logical supporting classes. Names are proposed abstractions for analysis, not Walmart proprietary classes.')
doc.add_heading('2. System Boundary and Main Actors',1); table(doc,['Actor','Responsibilities'],[('Guest','Browse, search and add guest-context shopping items'),('Registered Customer','Account, wishlist, reorder and order history'),('Fulfillment','Availability, pickup, delivery and tracking'),('Payment Adapter','Test authorization and status reconciliation'),('Administrator','Catalog and order operations')])
doc.add_heading('3. Functional Modules',1); table(doc,['Module','States / flow','Typical trigger'],module_rows,[2.2,2.7,2.2])
doc.add_heading('4. Conceptual Class Structure',1)
table(doc,['Class','Attributes','Relationships'],[('CustomerAccount','customerId,name,email,status','owns Cart; has many Orders'),('ShoppingCart','cartId,status,subtotal','contains CartItems'),('CartItem','productId,quantity,unitPrice','belongs to Cart; references Product'),('Product','productId,name,price,stock','belongs to Category'),('Category','categoryId,name','contains Products'),('Order','orderId,status,total','has Payment, Fulfillment and OrderItems'),('Payment','paymentId,status,reference','belongs to Order'),('Fulfillment','method,address/status','belongs to Order'),('GiftList','giftListId,title','owned by Customer')])
doc.add_picture(os.path.join(OUT,'diagrams','component_composition.png'),width=Inches(7.1)); add_caption(doc,'Figure 4-1. Conceptual UML component/class composition')
doc.add_heading('5. External-Dynamic Specification',1)
table(doc,['Operation','Arguments','Result','Constraint'],[('SearchService.searchProducts','query,filters','ProductList','query may be empty with category context'),('Cart.addItem','productId,quantity','CartResult','quantity 1–99 and stock sufficient'),('Cart.updateQuantity','productId,quantity','CartResult','quantity 1–99 or remove'),('Account.signIn','email,password','AuthenticationResult','valid credentials'),('Account.register','name,email,password','AuthenticationResult','password minimum length'),('Checkout.validate','cart,address,fulfillment','ValidationResult','cart and fields valid'),('Payment.authorize','amount,testMethod','PaymentResult','idempotency required'),('Order.place','checkout,payment','OrderResult','payment reconciled'),('Order.track','orderId','OrderStatus','customer or support authorized'),('Fulfillment.estimate','address,items','FulfillmentOptions','location and stock eligible')],[2.4,2.0,1.2,1.5])
doc.add_heading('6. Module-to-Class Mapping',1)
table(doc,['Feature','Supporting classes'],[('Search','SearchService, Product, Category'),('Rollbacks','PromotionService, Product'),('Pharmacy','PharmacyService, Product, Eligibility'),('Gifting','GiftList, CustomerAccount, Product'),('Cart','ShoppingCart, CartItem, Inventory'),('Checkout','Cart, Fulfillment, Payment, Order'),('Holiday/Meals','ContentService, Product, Category'),('Tracking','Order, Fulfillment, Notification')])
doc.add_heading('7. Business Rules',1)
for x in ['Only available products may be added or submitted.','Cart quantity must be positive and capped.','Checkout requires non-empty cart, address context and fulfillment.','A confirmed order requires successful payment reconciliation.','Customer-specific operations require authentication.','Duplicate checkout submissions must return or reconcile one order.']:
    doc.add_paragraph(x,style='List Bullet')
doc.add_heading('8. Assumptions and Limitations',1)
para(doc,'This is a black-box conceptual model based on supplied screenshots and public feature names. It does not expose or infer Walmart proprietary database schemas, service boundaries or production API signatures.')
doc.add_heading('9. Conclusion',1)
para(doc,'The FST provides reusable logical classes and operations for a maintainable e-commerce re-engineering prototype.')
doc.save(os.path.join(OUT,'Walmart_FST_Functional_Specification_and_Class_Diagram.docx'))

# SST document
doc=Document(); setup(doc,'Walmart.com State Specification','Internal Dynamic Behavior, State Transitions, APIs and Composition','SST-WMT-001')
cover(doc,'Walmart.com','SST — State Specification, API and Component Composition','SST-WMT-001')
contents(doc,['Purpose','Scope and State Ownership','State Definitions','Detailed State Transitions','UML State Machines','API Specification','API Interaction','Component Composition','State Persistence','Exception Handling','Non-Functional Requirements','Assumptions','Conclusion'])
doc.add_heading('1. Purpose',1); para(doc,'This State Specification defines how an e-commerce application moves between states in response to user events and API responses. Every transition includes a guard, action and next state.')
doc.add_heading('2. Scope and State Ownership',1)
table(doc,['Stateful area','Maintained state','Owner'],[('Session','Signed Out, Authenticating, Authenticated, Expired','Auth/Session service'),('Catalog','Idle, Searching, Results, Empty, Detail','Catalog UI and API'),('Cart','Empty, Active, Updating, Blocked','Cart store/service'),('Checkout','Review, Validating, Blocked, Ready','Checkout service'),('Payment','Idle, Processing, Failed, Authorized','Payment adapter'),('Order','Confirmed, Fulfillment, Shipped, Completed, Cancelled','Order service'),('Feature','Available, Loading, Restricted, Unavailable','Feature service')])
doc.add_heading('3. State Definitions',1); table(doc,['ID','State','Meaning'],states,[.55,2.05,4.5])
doc.add_heading('4. Detailed State Transition Specification',1)
table(doc,['Current','Event','Guard / Condition','System Action','Next'],sst_rows,[1.25,1.65,1.75,2.2,1.1])
doc.add_heading('5. UML State Machine Diagrams',1)
for title,file,cap in [('5.1 Authentication','authentication.png','Figure 5-1. Authentication state machine'),('5.2 Product Search','search.png','Figure 5-2. Search and product selection'),('5.3 Shopping Cart','cart.png','Figure 5-3. Shopping cart state machine'),('5.4 Checkout and Payment','checkout.png','Figure 5-4. Checkout and payment'),('5.5 Order Processing','order.png','Figure 5-5. Order processing'),('5.6 Delivery and Pickup','fulfillment.png','Figure 5-6. Delivery and pickup')]:
    doc.add_heading(title,2); doc.add_picture(os.path.join(OUT,'diagrams',file),width=Inches(7.1)); add_caption(doc,cap)
doc.add_heading('6. API Specification',1)
table(doc,['Service','Method','Endpoint','Purpose','Parameters','Result','State'],api_rows,[1.0,.55,1.55,1.25,1.25,1.25,1.25])
doc.add_heading('7. API Interaction and State Management',1)
table(doc,['Step','Interaction','State effect'],[('1','React dispatches request with loading state','Pending'),('2','Express validates request and authorization','Validating'),('3','Catalog/cart/checkout service evaluates state','State-specific'),('4','2xx response contains confirmed data','Success state'),('5','4xx response identifies guard failure','Blocked state'),('6','5xx or timeout produces recoverable error','Unavailable'),('7','Payment and order use idempotency','Exactly one final order'),('8','Fulfillment events append order status history','Tracking state')])
doc.add_heading('8. Component Composition',1)
table(doc,['Component','Responsibility','Dependencies'],[('Homepage / Navigation','Compose public shell','Location, Catalog'),('Search / Filter','Manage query and filters','Catalog API'),('Product Card / Detail','Render product and actions','Catalog, Cart, Wishlist'),('Cart','Display quantities and totals','Cart API, State store'),('Authentication','Login/register/logout','Auth API'),('Checkout','Address and fulfillment form','Checkout API'),('Payment','Test method and status','Payment adapter'),('Order','Confirmation and history','Order API'),('Delivery','Options and tracking','Fulfillment API'),('API Service Layer','Fetch, errors and idempotency','Express routes'),('State Management','Own UI and response state','API and local/session storage'),('Database','Persist configured data','MongoDB')])
doc.add_picture(os.path.join(OUT,'diagrams','component_composition.png'),width=Inches(7.1)); add_caption(doc,'Figure 8-1. Conceptual component composition')
doc.add_heading('9. Internal State Ownership and Persistence',1)
table(doc,['State','Owner','Persistence'],[('Session','Auth service','Token 7 days in demo'),('Search/filter','Search component','Temporary'),('Cart','Cart service','In-memory demo or MongoDB'),('Checkout','Checkout component/service','Temporary until submit'),('Payment attempt','Payment adapter','Status and provider reference'),('Order/status','Order service','Persistent in production'),('Wishlist','Wishlist service','Persistent per account'),('Notification','Notification component','Queue or delivery log')])
doc.add_heading('10. Exception Handling and Recovery',1)
table(doc,['ID','Situation','State','Event','System action','Recovery'],exception_rows,[.55,1.25,1.15,1.25,2.25,1.15])
doc.add_heading('11. Non-Functional Requirements',1)
table(doc,['Quality','Requirement'],[('Performance','Loading feedback and bounded queries'),('Security','JWT, hashed passwords, server validation and test payments'),('Scalability','Horizontal API scaling and pagination'),('Availability','Retry, timeout and fallback behavior'),('Reliability','Idempotency and reconciliation'),('Consistency','Server-authoritative totals and inventory'),('Accessibility','Keyboard, labels and reduced motion'),('Maintainability','Small reusable components and route modules')])
doc.add_heading('12. Assumptions and Constraints',1)
para(doc,'The endpoints, state names and diagrams are illustrative design assumptions for the built prototype. They must not be interpreted as verified Walmart APIs or internal architecture. The demo can use an in-memory store or MongoDB when MONGO_URI is configured.')
doc.add_heading('13. Conclusion',1)
para(doc,'The SST combines meaningful state names, explicit guards and API triggers with separate UML views for the main workflows. It provides an implementation-oriented trace for the Marketly prototype and distinguishes proposed design from observed public functionality.')
doc.save(os.path.join(OUT,'Walmart_SST_State_Specification_API_and_Composition.docx'))

print('Generated:',*[os.path.join(OUT,n) for n in ['Walmart_Comprehensive_System_Documentation.docx','Walmart_FST_Functional_Specification_and_Class_Diagram.docx','Walmart_SST_State_Specification_API_and_Composition.docx']],sep='\n')
